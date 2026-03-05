import type { Principal } from "@icp-sdk/core/principal";

export type GroupId = bigint;
export type Time = bigint;

export interface Group {
  id: GroupId;
  name: string;
  leaderId: Principal;
  memberIds: Principal[];
  createdAt: Time;
}

export interface MemberStudyStats {
  memberId: Principal;
  totalSeconds: bigint;
  todaySeconds: bigint;
}
