import 'server-only';

import {VATUSA_API, VATUSA_API_KEY} from "@/actions/vatusa/config";
import {requestTimeout} from "@/lib/timeout";

export const createVatusaTrainingSession = async (location: number, studentCid: string, instructor_id: string,
                                                  session_date: Date, position: string, duration: string, notes: string, otsStatus: number) => {


    const timeSplit = session_date.toISOString().split("T");

    const sessionDate = timeSplit[0]+" "+timeSplit[1].split(":")[0]+":"+timeSplit[1].split(":")[1]

    let ticketObj: { [key: string]: string | number } = {
        'instructor_id': Number(instructor_id),
        'session_date': sessionDate,
        'position': position,
        'duration': duration,
        'notes': notes ? notes : "No Notes",
        'location': location,
        'ots_status': otsStatus,
    };

    let ticketForm = [];
    for (let property in ticketObj) {
        let encodedKey = encodeURIComponent(property);
        let encodedValue = encodeURIComponent(ticketObj[property]);
        ticketForm.push(encodedKey + "=" + encodedValue);
    }

    const res = await fetch(`${VATUSA_API}/user/${studentCid}/training/record?apikey=${VATUSA_API_KEY}`, {
        signal: requestTimeout(),
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: ticketForm.join("&"),
    })



    const data = await res.json();

    return ''+data.data.id;
}

export const editVatusaTrainingSession = async (instructor_id: string, session_date: Date, position: string, duration: string, notes: string, otsStatus: number, id: string) => {
    const timeSplit = session_date.toISOString().split("T");

    const sessionDate = timeSplit[0]+" "+timeSplit[1].split(":")[0]+":"+timeSplit[1].split(":")[1]

    let ticketObj: { [key: string]: string | number } = {
        'instructor_id': Number(instructor_id),
        'session_date': sessionDate,
        'position': position,
        'duration': duration,
        'notes': notes ? notes : "No Notes",
        'ots_status': otsStatus,
    };

    let ticketForm = [];
    for (let property in ticketObj) {
        let encodedKey = encodeURIComponent(property);
        let encodedValue = encodeURIComponent(ticketObj[property]);
        ticketForm.push(encodedKey + "=" + encodedValue);
    }

    const res = await fetch(`${VATUSA_API}/training/record/${id}?apikey=${VATUSA_API_KEY}`, {
        signal: requestTimeout(),
        method: 'PUT',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: ticketForm.join("&")
    });

    const data = await res.json();

    return data.data.status;
}

export const deleteVatusaTrainingSession = async (id: string) => {
    const res = await fetch(`${VATUSA_API}/training/record/${id}?apikey=${VATUSA_API_KEY}`, {
        signal: requestTimeout(),
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
        },
    });


    return res.ok;
}