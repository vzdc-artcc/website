-- event times are whole minutes, as the site shows them. older events kept the seconds of when their form was opened
UPDATE "Event" SET "start" = date_trunc('minute', "start"), "end" = date_trunc('minute', "end");
