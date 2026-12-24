// noinspection JSUnusedGlobalSymbols,ES6UnusedImports

import NextAuth from "next-auth"
import type {Profile as VatsimProfile, User as SiteUser} from "@/types/auth";

// makes next-auth use the types of types/auth.ts. everything else imports those directly.
declare module "next-auth" {

    interface Profile extends VatsimProfile {
    }

    interface User extends SiteUser {
        email: string,
    }

    interface AdapterUser extends User {
    }

    interface Session {
        user: User
    }

}
