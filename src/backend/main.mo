import Map "mo:core/Map";
import Time "mo:core/Time";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Int "mo:core/Int";
import Bool "mo:core/Bool";
import Nat "mo:core/Nat";
import Iter "mo:core/Iter";
import Debug "mo:core/Debug";
import Runtime "mo:core/Runtime";
import Migration "migration";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

// Apply migration with 'with' clause
(with migration = Migration.run)
actor {
  // Include prefabricated authentication system (see "authorization" component)
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  type SubjectId = Nat;
  type SessionId = Nat;
  type GroupId = Nat;

  type Subject = {
    id : SubjectId;
    name : Text;
    createdAt : Time.Time;
  };

  type Session = {
    id : SessionId;
    subjectId : SubjectId;
    startTime : Time.Time;
    endTime : ?Time.Time;
    duration : ?Int; // Duration in nanoseconds
  };

  type StudySession = {
    id : SessionId;
    subjectId : SubjectId;
    startTime : Time.Time;
    endTime : ?Time.Time;
    duration : ?Int;
  };

  type Group = {
    id : GroupId;
    name : Text;
    leaderId : Principal;
    memberIds : [Principal];
    createdAt : Time.Time;
  };

  type MemberStudyStats = {
    memberId : Principal;
    totalSeconds : Int;
    todaySeconds : Int;
  };

  type UserProfile = {
    name : Text;
  };

  module Subject {
    public func compare(s1 : Subject, s2 : Subject) : Order.Order {
      Nat.compare(s1.id, s2.id);
    };
  };

  module Session {
    public func compare(s1 : Session, s2 : Session) : Order.Order {
      Nat.compare(s1.id, s2.id);
    };
  };

  module Group {
    public func compare(g1 : Group, g2 : Group) : Order.Order {
      Nat.compare(g1.id, g2.id);
    };
  };

  let subjects = Map.empty<SubjectId, Subject>();
  let sessions = Map.empty<SessionId, Session>();
  let groups = Map.empty<GroupId, Group>();
  let userProfiles = Map.empty<Principal, UserProfile>();

  var nextSubjectId : SubjectId = 1;
  var nextSessionId : SessionId = 1;
  var nextGroupId : GroupId = 1;

  // User Profile Functions
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Subjects
  public shared ({ caller }) func addSubject(name : Text) : async SubjectId {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add subjects");
    };
    let id = nextSubjectId;
    nextSubjectId += 1;
    let subject : Subject = {
      id;
      name;
      createdAt = Time.now();
    };
    subjects.add(id, subject);
    id;
  };

  public shared ({ caller }) func renameSubject(subjectId : SubjectId, newName : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can rename subjects");
    };
    switch (subjects.get(subjectId)) {
      case (?subject) {
        let updatedSubject = { subject with name = newName };
        subjects.add(subjectId, updatedSubject);
      };
      case (null) { Runtime.trap("Subject not found") };
    };
  };

  public shared ({ caller }) func deleteSubject(subjectId : SubjectId) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete subjects");
    };
    subjects.remove(subjectId);

    // Remove all sessions for this subject
    let toRemove = sessions.entries().filter(func((_, s)) { s.subjectId == subjectId });
    for ((id, _) in toRemove) {
      sessions.remove(id);
    };
  };

  // Sessions
  public shared ({ caller }) func startSession(subjectId : SubjectId) : async SessionId {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can start sessions");
    };
    if (not subjects.containsKey(subjectId)) {
      Runtime.trap("Invalid subject");
    };
    let id = nextSessionId;
    nextSessionId += 1;
    let session : Session = {
      id;
      subjectId;
      startTime = Time.now();
      endTime = null;
      duration = null;
    };
    sessions.add(id, session);
    id;
  };

  public shared ({ caller }) func endSession(sessionId : SessionId) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can end sessions");
    };

    switch (sessions.get(sessionId)) {
      case (?session) {
        switch (session.endTime) {
          case (?_) { Runtime.trap("Session already ended") };
          case (null) {
            let endTime = Time.now();
            let duration = endTime - session.startTime;
            let updatedSession = {
              session with
              endTime = ?endTime;
              duration = ?duration;
            };
            sessions.add(sessionId, updatedSession);
          };
        };
      };
      case (null) { Runtime.trap("Session not found") };
    };
  };

  public query ({ caller }) func getSessionsBySubject(subjectId : SubjectId) : async [Session] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view sessions");
    };
    sessions.values().toArray().filter(func(s) { s.subjectId == subjectId }).sort();
  };

  public query ({ caller }) func getAllSessions() : async [Session] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view sessions");
    };
    sessions.values().toArray().sort();
  };

  public query ({ caller }) func getSubjects() : async [Subject] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view subjects");
    };
    subjects.values().toArray().sort();
  };

  public query ({ caller }) func getSubjectById(subjectId : SubjectId) : async Subject {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view subjects");
    };
    Debug.print("Session subject id: " # subjectId.toText());
    switch (subjects.get(subjectId)) {
      case (?subject) { subject };
      case (null) { Runtime.trap("Subject not found") };
    };
  };

  // Study Groups
  public shared ({ caller }) func createGroup(name : Text) : async GroupId {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create groups");
    };
    let id = nextGroupId;
    nextGroupId += 1;
    let group : Group = {
      id;
      name;
      leaderId = caller;
      memberIds = [caller];
      createdAt = Time.now();
    };
    groups.add(id, group);
    id;
  };

  public query ({ caller }) func getGroups() : async [Group] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view groups");
    };
    let groupsArray = groups.values().toArray();
    groupsArray.sort();
  };

  public query ({ caller }) func getMyGroups() : async [Group] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view groups");
    };
    let myGroups = groups.values().toArray().filter(
      func(g) {
        g.memberIds.any(
          func(id) {
            Principal.equal(id, caller);
          }
        );
      }
    );
    myGroups.sort();
  };

  public shared ({ caller }) func joinGroup(groupId : GroupId) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can join groups");
    };
    switch (groups.get(groupId)) {
      case (?group) {
        if (
          group.memberIds.any(
            func(id) {
              Principal.equal(id, caller);
            }
          )
        ) {
          Runtime.trap("Already a member");
        };
        let updatedGroup = {
          group with
          memberIds = group.memberIds.concat([caller]);
        };
        groups.add(groupId, updatedGroup);
      };
      case (null) { Runtime.trap("Group not found") };
    };
  };

  public shared ({ caller }) func leaveGroup(groupId : GroupId) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can leave groups");
    };
    switch (groups.get(groupId)) {
      case (?group) {
        if (Principal.equal(group.leaderId, caller)) {
          Runtime.trap("Group leaders cannot leave. Delete the group instead");
        };
        let updatedGroup = {
          group with
          memberIds = group.memberIds.filter(
            func(id) {
              not Principal.equal(id, caller);
            }
          );
        };
        groups.add(groupId, updatedGroup);
      };
      case (null) { Runtime.trap("Group not found") };
    };
  };

  public shared ({ caller }) func deleteGroup(groupId : GroupId) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete groups");
    };
    switch (groups.get(groupId)) {
      case (?group) {
        if (not Principal.equal(group.leaderId, caller)) {
          Runtime.trap("Only the group leader can delete the group");
        };
        groups.remove(groupId);
      };
      case (null) { Runtime.trap("Group not found") };
    };
  };

  public query ({ caller }) func getGroupMemberStats(groupId : GroupId) : async [MemberStudyStats] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view group stats");
    };

    switch (groups.get(groupId)) {
      case (?group) {
        // Since sessions are global and don't have ownerPrincipal, return zeros for all members
        let memberStats = group.memberIds.map(
          func(memberId) {
            let totalSeconds = 0;
            let todaySeconds = 0;
            {
              memberId;
              totalSeconds;
              todaySeconds;
            };
          }
        );
        memberStats;
      };
      case (null) { Runtime.trap("Group not found") };
    };
  };
};
