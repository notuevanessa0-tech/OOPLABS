# OOP Lab 1 — From Shared State to a First Class

## Part 0 — Setup Check

`node hello.ts` prints `Lab 1`. Node version is 22 or later, so it runs the `.ts` file directly.

## Part 1 — Day 1: Procedural Is Sufficient

**Question 1** — No. At day 1 there is one array and two functions, no rule to protect and no state to keep consistent, so a class would add ceremony (`new`, a constructor, `this`) without protecting anything. The program is small enough to read at a glance; a class becomes worth it when rules and data start having to stay together.

## Part 2 — The System Grows, and Cracks Appear

### 2.1 Activity — The Forgotten Push

**Prediction 1** — **An error during execution.** Nothing is underlined and nothing warns before running; the program starts normally, prints the two courses from Checkpoint 2a, and then stops with a `TypeError` when `enroll(2, "Ibrahima")` runs.

**Question 2** — What happens:

- `courseNames.push("Computer Networks")` **succeeds** — `courseNames` now has three entries, so the arrays are no longer the same length.
- `enroll(2, "Ibrahima")` reaches the line `if (enrolledStudents[courseIndex].length >= capacities[courseIndex])` and throws:

```text
TypeError: Cannot read properties of undefined (reading 'length')
```

`enrolledStudents[2]` is `undefined` — that array has only two rows — so reading `.length` on it fails. The error is raised **inside `enroll`**, on the capacity-check line, triggered by the call `enroll(2, "Ibrahima")`. Because the throw happens there, `printCourse(2)` never runs.

Nothing warned before the program ran: the compiler sees `enrolledStudents[courseIndex]` as a `string[]` whatever the index is (an out-of-range index is not a type error), and `node` does not type-check at all. The defect was found only by running the program, and only because the missing row was actually touched.

### 2.2 Activity — Silent Corruption

**Prediction 2** — After `capacities[0] = -100`, `enroll(0, ...)` **adds nobody, ever again**, and **no error is produced**. The check `enrolledStudents[0].length >= capacities[0]` compares `2 >= -100`, which is true, so the function returns immediately for every student. The output of `printCourse(0)` is unchanged and healthy-looking.

**Question 3** — With no error anywhere, there is nothing to follow: you would have to find every place that writes to `capacities` and read them, or bisect by commenting out blocks of the 100,000 lines until the symptom disappears. In practice you would search the codebase for `capacities[` and for any loop that assigns into it, then trace which assignment could have produced a negative number — the work is proportional to the size of the code, not to the size of the bug, and the bug is three characters long.

## Part 3 — The Shotgun Change, Measured

**Question 4** — Both violate the **capacity invariant**: a course must never hold more students than its capacity. `importEnrollment` pushes straight into the array with no check at all, so it can push past the limit, and it does not check for duplicates either. `transferStudent` checks nothing about the **destination** course, so a transfer into a full course overfills it (it also fails to check that the student is not already in the destination).

### 3.1 The New Requirement

| Function | Edited? | Are you certain it needed (or did not need) the check? |
|---|---|---|
| `addCourse` | Yes | Yes — it must push `true` into `registrationOpen`, otherwise the arrays desynchronise and every later read of `registrationOpen[i]` is `undefined` (falsy), which would silently close every course. |
| `enroll` | Yes | Yes — it is the main door into a course and must refuse when registration is closed. |
| `importEnrollment` | Yes | Yes — it is a second door into the same array; leaving it unchecked means a closed course can still be filled through imports. Finding it required reading every function, because nothing marks it as "a door". |
| `transferStudent` | Yes | Yes, on the destination side only — the student must not be moved **into** a closed course; removing them from the origin is still fine. |
| `withdraw` | No | I had to decide this: leaving a closed course must remain possible, otherwise closing registration would trap students. The decision is mine, not the requirement's. |
| `printCourse` | No | Yes — printing reads nothing that closing affects. (One might also print the status, but that is a new feature, not this requirement.) |

**Question 5** — **4** functions edited (`addCourse`, `enroll`, `importEnrollment`, `transferStudent`), out of 6 read. Two of them (`importEnrollment`, `transferStudent`) could only be found by reading the whole file, because nothing in their signatures says "this writes to a course".

**Question 6** — The requirement does not say. I decided that a transfer **into** a closed course is **refused**, and the withdrawal from the origin is then cancelled too (the checks run before the `splice`), so a refused transfer changes nothing.

Where the decision is recorded: **nowhere, unless you write it down.** It exists only as the position of two `if` lines inside `transferStudent`, and the next developer has to reverse-engineer the intent from them — or, worse, does not notice them and "fixes" the function by moving the `splice` up. In the procedural version a policy decision has no home; at best it gets a comment, which nothing enforces. (This is one of the things a class improves: a rule can become a named method or a documented parameter instead of an unlabelled `if` in the middle of a function.)

## Part 4 — The Class, Built Step by Step

**Prediction 3** — **No.** `oop` and `databases` are two separate objects, each with its own `enrolledStudents` array created by the class body when `new Course()` runs. `oop.enroll()` works on `this`, which is `oop`, so it can only ever push into `oop`'s array. Confirmed by running: `[ 'Awa', 'Mamadou' ]` and `[ 'Fatou' ]`.

**Question 7** — **1** method edited (`enroll`); `closeRegistration()` and the `registrationOpen` field are new code, not edits to existing rules. Compare with Question 5: 4 functions edited and 6 read.

The difference in one sentence: the data and the rules that govern it now live in the same place, so every caller goes through the one door that holds the check, whereas in the procedural version the state was spread over parallel arrays and each of the four functions that wrote to them was a separate door that had to be closed by hand — and two of those doors were invisible from the outside.

## Part 5 — The Open Door

**Question 8** — **`private`** — information hiding, i.e. encapsulation of the fields. `capacity` and `enrolledStudents` are public, so `oop.capacity = -100` is a perfectly legal assignment from outside the class: the object is responsible for its state in principle, but the language still lets anyone reach in and write it directly. `enroll()` then keeps faithfully enforcing a rule about a capacity that no longer means anything. The class needs its fields made `private`, a constructor (or a setter) that validates the capacity when it is set, and getters for the values that outside code legitimately needs to read — so that the only way to change the state is through the object's own behaviour.