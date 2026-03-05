import Time "mo:core/Time";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";

module {
  type Subject = {
    id : Nat;
    name : Text;
    createdAt : Time.Time;
  };

  type Session = {
    id : Nat;
    subjectId : Nat;
    startTime : Time.Time;
    endTime : ?Time.Time;
    duration : ?Int;
  };

  type Group = {
    id : Nat;
    name : Text;
    leaderId : Principal;
    memberIds : [Principal];
    createdAt : Time.Time;
  };

  type UserProfile = {
    name : Text;
  };

  type OldActor = {
    subjects : Map.Map<Nat, Subject>;
    sessions : Map.Map<Nat, Session>;
    nextSubjectId : Nat;
    nextSessionId : Nat;
  };

  type NewActor = {
    subjects : Map.Map<Nat, Subject>;
    sessions : Map.Map<Nat, Session>;
    groups : Map.Map<Nat, Group>;
    userProfiles : Map.Map<Principal, UserProfile>;
    nextSubjectId : Nat;
    nextSessionId : Nat;
    nextGroupId : Nat;
  };

  public func run(old : OldActor) : NewActor {
    {
      old with
      groups = Map.empty<Nat, Group>();
      userProfiles = Map.empty<Principal, UserProfile>();
      nextGroupId = 1;
    };
  };
};
