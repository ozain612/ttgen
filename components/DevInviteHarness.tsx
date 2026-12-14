"use client";

import type { PendingSubmission } from "@/lib/kv";
import InviteForm from "./InviteForm";
import PendingList from "./PendingList";

const classes = [{ id: "1A", name: "Class 1A" }];
const subjects = [
  { id: "S_CCA", name: "CCA" },
  { id: "S_STUDY", name: "Study Period" },
  { id: "ENG", name: "English" },
  { id: "F_ASSEMBLY", name: "Assembly" },
];
const periods = [{ id: "P1" }, { id: "P2" }];
const fixed = [{ day: "Saturday", periodId: "P1", name: "CCA" }];
const submissions: PendingSubmission[] = [
  {
    id: "p1",
    type: "new",
    targetTeacherId: null,
    name: "Test Teacher",
    classTeacherOf: null,
    rows: [{ classId: "1A", subjectId: "", subjectName: "english" }],
    availability: [],
    createdAt: "",
  },
];

export default function DevInviteHarness() {
  return (
    <div>
      <h1>Dev invite form</h1>
      <InviteForm
        classes={classes}
        subjects={subjects}
        periods={periods}
        fixed={fixed}
        initial={{ name: "", classTeacherOf: null, rows: [], availability: [] }}
        submitLabel="Submit"
        successMessage="Sent."
        onSubmit={async () => ({ ok: true })}
      />
      <h2>Pending list</h2>
      <PendingList
        submissions={submissions}
        classes={classes}
        subjects={subjects}
        periods={periods}
        fixed={fixed}
        existingNames={[]}
        existingSubjectNames={["English", "CCA"]}
      />
    </div>
  );
}
