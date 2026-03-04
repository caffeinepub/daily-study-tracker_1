import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type SessionId = bigint;
export type Time = bigint;
export interface Session {
    id: SessionId;
    startTime: Time;
    duration?: bigint;
    endTime?: Time;
    subjectId: SubjectId;
}
export type SubjectId = bigint;
export interface Subject {
    id: SubjectId;
    name: string;
    createdAt: Time;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addSubject(name: string): Promise<SubjectId>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    deleteSubject(subjectId: SubjectId): Promise<void>;
    endSession(sessionId: SessionId): Promise<void>;
    getAllSessions(): Promise<Array<Session>>;
    getCallerUserRole(): Promise<UserRole>;
    getSessionsBySubject(subjectId: SubjectId): Promise<Array<Session>>;
    getSubjectById(subjectId: SubjectId): Promise<Subject>;
    getSubjects(): Promise<Array<Subject>>;
    isCallerAdmin(): Promise<boolean>;
    renameSubject(subjectId: SubjectId, newName: string): Promise<void>;
    startSession(subjectId: SubjectId): Promise<SessionId>;
}
