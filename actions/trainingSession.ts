'use server';

import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {Lesson, Prisma, TrainingSession} from "@/generated/prisma/client";
import {User} from "@/types/auth";
import {
    createVatusaTrainingSession,
    deleteVatusaTrainingSession,
    editVatusaTrainingSession
} from "@/actions/vatusa/training";
import {formatZuluDate, getDuration} from "@/lib/date";
import {
    sendInstructorsTrainingSessionCreatedEmail,
    sendStudentOtsRecNotificationEmail,
    sendTrainingSessionCreatedEmail
} from "@/actions/mail/training";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {TrainingSessionIndicatorWithAll} from "@/components/TrainingSession/TrainingSessionForm";
import {after} from "next/server";
import {writeDossier} from "@/actions/dossier";
import {deleteSolo} from "@/actions/solo";
import {isInstructorOrStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {stringFilter, userSearchWhere} from "@/lib/dataGrid";

type TrainingTicketWithLesson = {
    lesson: Lesson,
    passed: boolean,
};

type SavedTrainingSession = TrainingSession & {
    student: User,
    instructor: { fullName: string | null, },
    tickets: TrainingTicketWithLesson[],
};

const trainingSessionZ = z.object({
    student: z.string().min(1, {
        error: "You must select a student."
    }),
    start: z.date({
        error: (issue) => issue.input === undefined ? "You must select a start date." : undefined
    }),
    end: z.date({
        error: (issue) => issue.input === undefined ? "You must select an end date." : undefined
    }),
    additionalComments: z.string().optional(),
    trainerComments: z.string().optional(),
    trainingTickets: z.array(z.object({
        lessonId: z.string(),
        scores: z.array(z.object({
            criteriaId: z.string(),
            cellId: z.string(),
        })),
    })).min(1, {
        error: "You must add at least one training ticket."
    }),
    additionalTrainers: z.array(z.object({
        trainerId: z.string().min(1, {
            error: "You must select an additional trainer."
        }),
        description: z.string().min(1, {
            error: "You must provide a description for the additional trainer."
        }),
    })),
    enableMarkdown: z.boolean().optional(),
}).refine(({start, end}) => {
    const diffInMinutes = (end.getTime() - start.getTime()) / (1000 * 60);
    return diffInMinutes >= 5 && diffInMinutes <= 12 * 60;
}, {
    error: "Session must be between 5 minutes and 12 hours long.",
    path: ['end'],
});

export const deleteTrainingSession = async (id: string) => {
    const session = await verifyPermission(isTrainingStaff);

    // same as the training session table: instructors and staff can delete any session, mentors only their own
    const oldTrainingSession = await prisma.trainingSession.findUnique({
        where: {id},
        select: {
            instructorId: true,
        },
    });

    if (!oldTrainingSession || (!isInstructorOrStaff(session.user) && oldTrainingSession.instructorId !== session.user.id)) {
        throw new Error('You do not have permission to perform this action.');
    }

    const trainingSession = await prisma.trainingSession.delete({
        where: {id},
        select: {
            vatusaId: true,
            student: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                },
            },
        },
    });

    await log("DELETE", "TRAINING_SESSION", `Deleted training session with student ${trainingSession.student.cid} - ${trainingSession.student.firstName} ${trainingSession.student.lastName}`);

    if (trainingSession.vatusaId) {
        await deleteVatusaTrainingSession(trainingSession.vatusaId);
    }

    revalidatePath('/training/sessions', "layout");
}

export const createOrUpdateTrainingSession = async (
    student: string,
    start: Date,
    end: Date,
    trainingTickets: {
        lessonId: string,
        scores: { criteriaId: string, cellId: string, }[],
    }[],
    additionalTrainers: { trainerId: string, description: string, }[],
    additionalComments: string,
    trainerComments: string,
    enableMarkdown: boolean,
    performanceIndicator?: TrainingSessionIndicatorWithAll,
    id?: string,
) => {

    const session = await verifyPermission(isTrainingStaff);

    const result = trainingSessionZ.safeParse({
        student,
        start,
        end,
        trainingTickets,
        additionalTrainers,
        additionalComments,
        trainerComments,
        enableMarkdown,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {data} = result;

    const additionalIds = data.additionalTrainers.map((at) => at.trainerId);
    if (additionalIds.includes(data.student) || additionalIds.includes(session.user.id)) {
        return {
            errors: [{
                message: "You cannot add the student or yourself as an additional trainer."
            }]
        };
    }

    const [oldTrainingSession, firstLessonIndicator, cells] = await Promise.all([
        id ? prisma.trainingSession.findUnique({
            where: {id},
            select: {
                instructorId: true,
                tickets: {
                    include: {
                        lesson: true,
                    },
                },
            },
        }) : null,
        prisma.lessonPerformanceIndicator.findUnique({
            where: {
                lessonId: data.trainingTickets[0].lessonId,
            },
            select: {
                id: true,
            },
        }),
        prisma.lessonRubricCell.findMany({
            where: {
                id: {
                    in: data.trainingTickets.flatMap((t) => t.scores.map((s) => s.cellId)),
                },
            },
            select: {
                id: true,
                criteriaId: true,
                points: true,
                criteria: {
                    select: {
                        passing: true,
                    },
                },
            },
        }),
    ]);

    // same as the edit training session page: mentors can only edit their own sessions
    if (id && (!oldTrainingSession || (session.user.roles.includes("MENTOR") && oldTrainingSession.instructorId !== session.user.id))) {
        return {errors: [{message: "You do not have permission to edit this training session."}]};
    }

    // the performance indicator is only sent when it is filled out (always for new sessions)
    if (firstLessonIndicator && (id ? performanceIndicator : true) && !performanceIndicator?.categories.every((category) => category.criteria.every((criteria) => !!criteria.marker))) {
        return {
            errors: [{
                message: "You must fill out ALL the performance indicators to submit this ticket."
            }]
        };
    }

    // the scores are checked against the rubric instead of trusting the pass/fail from the form
    const cellsById = new Map(cells.map((cell) => [cell.id, cell]));
    let missingScore = false;
    const tickets = data.trainingTickets.map((ticket) => {
        const scores = ticket.scores.map((score) => {
            const cell = cellsById.get(score.cellId);
            if (cell?.criteriaId !== score.criteriaId) {
                missingScore = true;
            }
            return {
                criteriaId: score.criteriaId,
                cellId: score.cellId,
                passed: !!cell && cell.points >= cell.criteria.passing,
            };
        });

        return {
            lessonId: ticket.lessonId,
            scores,
            passed: scores.every((score) => score.passed),
        };
    });

    if (missingScore) {
        return {errors: [{message: "Every rubric criteria must be scored."}]};
    }

    const sessionData = {
        start: data.start,
        end: data.end,
        additionalComments: data.additionalComments,
        trainerComments: data.trainerComments,
        enableMarkdown: data.enableMarkdown,
    };

    const ticketsData = {
        create: tickets.map((ticket) => ({
            lesson: {connect: {id: ticket.lessonId}},
            scores: {
                create: ticket.scores.map((score) => ({
                    criteria: {connect: {id: score.criteriaId}},
                    cell: {connect: {id: score.cellId}},
                    passed: score.passed,
                })),
            },
            passed: ticket.passed,
        })),
    };

    const include = {
        student: true,
        instructor: {
            select: {
                fullName: true,
            },
        },
        tickets: {
            include: {
                lesson: true,
            },
        },
    } satisfies Prisma.TrainingSessionInclude;

    const trainingSession = await prisma.$transaction(async (tx) => {
        const trainingSession = id ? await tx.trainingSession.update({
            where: {id},
            data: {
                ...sessionData,
                tickets: {
                    deleteMany: {},
                    ...ticketsData,
                },
                additionalTrainers: {
                    deleteMany: {},
                    create: data.additionalTrainers,
                },
            },
            include,
        }) : await tx.trainingSession.create({
            data: {
                ...sessionData,
                student: {connect: {id: data.student}},
                instructor: {connect: {id: session.user.id}},
                tickets: ticketsData,
                additionalTrainers: {
                    create: data.additionalTrainers,
                },
            },
            include,
        });

        if (performanceIndicator) {
            await tx.trainingSessionPerformanceIndicator.deleteMany({
                where: {
                    sessionId: trainingSession.id,
                },
            });

            await tx.trainingSessionPerformanceIndicator.create({
                data: {
                    sessionId: trainingSession.id,
                    categories: {
                        create: performanceIndicator.categories.map((category) => ({
                            name: category.name,
                            order: category.order,
                            criteria: {
                                create: category.criteria.map((score) => ({
                                    name: score.name,
                                    order: score.order,
                                    marker: score.marker,
                                    comments: score.comments,
                                })),
                            },
                        })),
                    },
                },
            });
        }

        return trainingSession;
    }) as SavedTrainingSession;

    const oldTickets = oldTrainingSession?.tickets || [];
    const passedLessons = trainingSession.tickets.filter((t) => t.passed).map((t) => t.lesson);

    const [vatusaId, rosterUpdates, release] = await Promise.all([
        upsertVatusaTrainingSession(session.user.cid, trainingSession),
        fetchAndUpdateRosterChanges(trainingSession.student, oldTickets.filter((t) => t.passed).map((t) => t.lesson), passedLessons),
        fetchAndUpdateReleaseRequest(trainingSession.student, passedLessons),
    ]);

    await deleteOtsRecs(trainingSession.student, trainingSession.tickets.map((t) => t.lesson));

    const otsRec = await createOtsRecommendation(trainingSession, oldTickets);

    const studentText = `${trainingSession.student.cid} - ${trainingSession.student.firstName} ${trainingSession.student.lastName}`;

    if (vatusaId !== trainingSession.vatusaId) {
        await prisma.trainingSession.update({
            where: {id: trainingSession.id},
            data: {
                vatusaId,
            },
        });
    }

    if (id) {
        await log("UPDATE", "TRAINING_SESSION", `Updated training session with student ${studentText}`);
    } else {
        after(() => sendTrainingSessionCreatedEmail(trainingSession.student, trainingSession).catch(console.error));

        await log("CREATE", "TRAINING_SESSION", `Created training session with student ${studentText}`);
    }

    revalidatePath('/training/sessions', "layout");

    return {release: release || undefined, rosterUpdates, otsRec};
}

export const fetchTrainingSessions = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem, onlyUserId?: string) => {
    const session = await verifyPermission();

    // students can only see their own training sessions
    if (!isTrainingStaff(session.user)) {
        onlyUserId = session.user.id;
    }

    // filtering by student, instructor, etc. must not remove the only user restriction
    const where: Prisma.TrainingSessionWhereInput = {
        AND: [getWhere(filter), onlyUserId ? {studentId: onlyUserId} : {}],
    };

    const orderBy: Prisma.TrainingSessionOrderByWithRelationInput = {};
    if (sort.length > 0) {
        orderBy[sort[0].field === 'start' ? 'start' : 'end'] = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }

    const userSelect = {
        select: {
            id: true,
            cid: true,
            firstName: true,
            lastName: true,
        },
    };

    return prisma.$transaction([
        prisma.trainingSession.count({
            where,
        }),
        prisma.trainingSession.findMany({
            orderBy,
            where,
            include: {
                student: userSelect,
                instructor: userSelect,
                tickets: {
                    select: {
                        id: true,
                        passed: true,
                        lesson: {
                            select: {
                                id: true,
                                identifier: true,
                            },
                        },
                    },
                },
            },
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.TrainingSessionWhereInput => {
    switch (filter?.field) {
        case 'student':
            return {
                student: userSearchWhere(filter),
            };
        case 'instructor':
            return {
                instructor: userSearchWhere(filter),
            };
        case 'lessons':
            return {
                tickets: {
                    some: {
                        lesson: {
                            OR: [
                                {identifier: stringFilter(filter)},
                                {name: stringFilter(filter)},
                            ],
                        },
                    },
                },
            };
        default:
            return {};
    }
}

const getOtsStatus = (trainingTickets: TrainingTicketWithLesson[]): number => {
    const otsTicket = trainingTickets.find((ticket) => ticket.lesson.instructorOnly);

    if (otsTicket) {
        return otsTicket.passed ? 1 : 2; // OTS Pass or OTS Fail
    }

    return trainingTickets.some((ticket) => ticket.lesson.notifyInstructorOnPass) ? 3 : 0; // OTS Recommended or Not OTS
}

const upsertVatusaTrainingSession = async (instructorCid: string, trainingSession: SavedTrainingSession) => {
    const ticketComment = trainingSession.tickets.map((t) => `${t.lesson.identifier}: ${t.passed ? 'PASS' : 'FAIL'}\n`).join('')
        + `\nCOMMENTS: \n\n${trainingSession.additionalComments || 'No additional comments from trainer'}`
        + `\n\nRefer to your training ticket in the vZDC website to see the scoring rubric.`;
    const duration = getDuration(trainingSession.start, trainingSession.end);
    const otsStatus = getOtsStatus(trainingSession.tickets);

    if (trainingSession.vatusaId) {
        const status = await editVatusaTrainingSession(trainingSession.student.cid, trainingSession.start, trainingSession.tickets.map((tt) => tt.lesson.position).join(','), duration, ticketComment, otsStatus, trainingSession.vatusaId);

        if (status !== 'OK') {
            await log("UPDATE", "TRAINING_SESSION", `As usual, a VATUSA error occurred when trying to POST training session.`)
        }
        return trainingSession.vatusaId;
    }

    const firstLesson = trainingSession.tickets[0].lesson;
    return createVatusaTrainingSession(firstLesson.location, trainingSession.student.cid, instructorCid, trainingSession.start, firstLesson.position, duration, ticketComment, otsStatus);
}

const fetchAndUpdateRosterChanges = async (student: User, oldPassedLessons: Lesson[], passedLessons: Lesson[]) => {
    const oldPassedLessonIds = oldPassedLessons.map((l) => l.id);

    const rosterUpdates = await prisma.lessonRosterChange.findMany({
        where: {
            lessonId: {
                in: passedLessons.map((l) => l.id).filter((lessonId) => !oldPassedLessonIds.includes(lessonId)),
            },
        },
        include: {
            certificationType: true,
        },
    });

    if (rosterUpdates.length === 0) {
        return rosterUpdates;
    }

    const soloCertifications = await prisma.soloCertification.findMany({
        where: {
            userId: student.id,
            certificationTypeId: {
                in: rosterUpdates.map((update) => update.certificationTypeId),
            },
        },
        select: {
            id: true,
        },
    });

    await Promise.all(soloCertifications.map((solo) => deleteSolo(solo.id)));

    await prisma.$transaction(rosterUpdates.map((update) => prisma.certification.upsert({
        where: {
            certificationTypeId_userId: {
                userId: student.id,
                certificationTypeId: update.certificationTypeId,
            },
        },
        create: {
            userId: student.id,
            certificationTypeId: update.certificationTypeId,
            certificationOption: update.certificationOption,
        },
        update: {
            certificationOption: update.certificationOption,
        },
    })));

    await Promise.all(rosterUpdates.map((update) => writeDossier(update.dossierText, student.cid)));

    return rosterUpdates;
}

const fetchAndUpdateReleaseRequest = async (student: User, passedLessons: Lesson[]) => {
    if (student.controllerStatus !== 'HOME' || !passedLessons.some((l) => l.releaseRequestOnPass)) {
        return null;
    }

    const [assignment, releaseRequest] = await Promise.all([
        prisma.trainingAssignment.findUnique({
            where: {
                studentId: student.id,
            },
            select: {
                id: true,
            },
        }),
        prisma.trainerReleaseRequest.findUnique({
            where: {
                studentId: student.id,
            },
            select: {
                id: true,
            },
        }),
    ]);

    if (!assignment || releaseRequest) {
        return null;
    }

    return prisma.trainerReleaseRequest.create({
        data: {
            studentId: student.id,
            submittedAt: new Date(),
        }
    });
}

// creates an OTS recommendation for the first lesson that notifies the instructors and was not passed before
const createOtsRecommendation = async (trainingSession: SavedTrainingSession, oldTickets: TrainingTicketWithLesson[]) => {
    const {student} = trainingSession;

    if (student.controllerStatus !== 'HOME') {
        return;
    }

    const newTicket = trainingSession.tickets.find((ticket) => ticket.lesson.notifyInstructorOnPass && ticket.passed
        && !oldTickets.some((oldTicket) => oldTicket.lesson.id === ticket.lesson.id && oldTicket.passed));

    if (!newTicket) {
        return;
    }

    const rec = await prisma.otsRecommendation.create({
        data: {
            studentId: student.id,
            notes: `${newTicket.lesson.identifier} w/ ${trainingSession.instructor.fullName} ON ${formatZuluDate(trainingSession.start)}.`,
        },
    });

    await log("CREATE", "OTS_RECOMMENDATION", `Created OTS recommendation for ${student.fullName} after passing lesson ${newTicket.lesson.identifier}.`);

    after(() => Promise.all([
        sendStudentOtsRecNotificationEmail(student, rec),
        sendInstructorsTrainingSessionCreatedEmail(student, trainingSession, newTicket.lesson),
    ]).catch(console.error));

    return rec;
}

const deleteOtsRecs = async (student: User, lessons: Lesson[]) => {
    if (lessons.some((l) => l.instructorOnly)) {
        await prisma.otsRecommendation.deleteMany({
            where: {
                studentId: student.id,
            }
        });

        await log("DELETE", "OTS_RECOMMENDATION", `Deleted OTS recommendations for ${student.fullName} due to running an OTS lesson.`);
    }
}
