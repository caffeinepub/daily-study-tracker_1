import Map "mo:core/Map";
import Time "mo:core/Time";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Int "mo:core/Int";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Iter "mo:core/Iter";
import Float "mo:core/Float";
import Runtime "mo:core/Runtime";
import Debug "mo:core/Debug";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  type SubjectId = Nat;
  type SessionId = Nat;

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
    duration : ?Int;
  };

  type SessionStats = {
    id : SessionId;
    subjectName : Text;
    startTime : Time.Time;
    endTime : ?Time.Time;
    duration : ?Int;
  };

  type StudySummary = {
    totalSeconds : Int;
    subjects : [SubjectSummary];
  };

  type SubjectSummary = {
    subjectId : SubjectId;
    subjectName : Text;
    totalSeconds : Int;
    totalSessions : Nat;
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

  let subjects = Map.empty<SubjectId, Subject>();
  let sessions = Map.empty<SessionId, Session>();

  var nextSubjectId : SubjectId = 1;
  var nextSessionId : SessionId = 1;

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
};
