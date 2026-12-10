# OOP Lab 6 — UML Part 2: Sequence Diagrams

## Exercise 1

**(a) Returns:** messages **3** (`true`), **5** (`6`) and **7** (`"dropped"`). Message 6 (`removeCredits(6)`) has no return drawn because the service does not use a value from it.

**(b)**
- `Course` must have `removeStudent(student)` (message **2**) and `getCredits()` (message **4**).
- `UndergraduateStudent` must have `removeCredits(6)` — i.e. `removeCredits(int)` (message **6**).

**(c)** As drawn there is no guard, so the flow continues unconditionally: the service still runs message 4 (`getCredits()`), gets `6` at message 5, and sends `removeCredits(6)` at message 6 — the student loses 6 credits even though they were never enrolled. Add an **`opt`** fragment with the guard `removed == true` around messages **4, 5 and 6** (equivalently an `alt` with an empty `else` branch for `removed == false`).

## Exercise 2

```mermaid
sequenceDiagram
    participant S as service: EnrollmentService
    participant P as printer: Printer
    create participant E as enrollment: Enrollment
    S->>E: new Enrollment(student, course)
    S-)P: printConfirmation(enrollment)
```

**(a)** The `enrollment` box is lower because the object does not exist before message 1: `create participant` starts its lifeline at the `new` message, so it is drawn at that point in time instead of at the top.

**(b)** Message 2 is drawn as a **solid line with an open (stick) arrowhead** — the asynchronous message symbol — because the sender does not wait for the printout and there is no return.

## Exercise 3 — `opt`

```mermaid
sequenceDiagram
    participant S as service: EnrollmentService
    participant C as course: Course
    participant L as lab: LabSession
    S->>C: hasLab()
    C-->>S: true
    opt course has a lab
        S->>L: reserveBench(student)
    end
```

## Exercise 4 — `alt`

```mermaid
sequenceDiagram
    actor User
    participant S as service: EnrollmentService
    participant C as course: Course
    participant W as waitlist: Waitlist
    User->>S: enroll(student, course)
    S->>C: hasSeatLeft()
    C-->>S: seat?
    alt a seat is left
        S->>C: addStudent(student)
        S-->>User: "enrolled"
    else no seat is left
        S->>W: add(student)
        S-->>User: "waitlisted"
    end
```

## Exercise 5 — `loop`

```mermaid
sequenceDiagram
    participant T as transcript: Transcript
    participant E as enrollment: Enrollment
    loop for each of the student's enrollments
        T->>E: getGrade()
        E-->>T: grade
        T->>E: getCredits()
        E-->>T: credits
    end
```

## Exercise 6 — `break`

```mermaid
sequenceDiagram
    actor User
    participant S as service: EnrollmentService
    participant C as course: Course
    participant St as student: UndergraduateStudent
    User->>S: enroll(student, course)
    S->>C: getPrerequisite()
    C-->>S: prereq
    S->>St: hasPassed(prereq)
    St-->>S: passed?
    break student has not passed the prerequisite
        S-->>User: "missing prerequisite"
    end
    S->>C: isOpen()
    C-->>S: open?
```

## Exercise 7 — `par`

```mermaid
sequenceDiagram
    participant G as grades: GradeService
    participant S as student: Student
    participant A as advisor: Advisor
    par
        G-)S: notify(grade)
    and
        G-)A: notify(grade)
    end
```

## Exercise 8

| Sentence from the requirements | Fragment |
|---|---|
| "For each course in the student's list, …" | `loop` |
| "If the student asked for a printed timetable, also print it." | `opt` |
| "The student pays the fees either by card or by bank transfer." | `alt` |
| "If registration is closed, refuse and stop." | `break` |
| "Email the student and the advisor at the same time." | `par` |

## Exercise 9

```mermaid
sequenceDiagram
    actor R as Registrar
    participant S as service: WaitlistService
    participant C as course: Course
    participant W as waitlist: Waitlist
    R->>S: promote(course, waitlist)
    S->>C: hasSeatLeft()
    C-->>S: seat?
    break no seat is left
        S-->>R: undefined
    end
    S->>W: next()
    W-->>S: next
    break the waitlist is empty
        S-->>R: undefined
    end
    S->>C: addStudent(next)
    S-->>R: next
```

## Exercise 10

```typescript
enrollAll(student: Student, courses: Course[]): number {
  let accepted = 0;
  for (const course of courses) {
    if (course.isOpen()) {
      const credits = course.getCredits();
      if (student.addCredits(credits)) {
        accepted++;
      }
    }
  }
  return accepted;
}
```

## Exercise 11

**1. The three mistakes**

| # | Line of the diagram | What is wrong | Correction |
|---|---|---|---|
| 1 | `C->>S: true` | A return is drawn with a **dashed** arrow; a solid arrow means a new call, so this reads as the course calling the service. | `C-->>S: true` |
| 2 | `S->>C: seats = seats - 1` | A message must name an **operation the receiver offers**. `seats = seats - 1` is an assignment to the course's private attribute, not an operation (and it breaks encapsulation — the service must not touch `seats`). | `S->>C: addStudent(student)` |
| 3 | `create participant E as enrollment: Enrollment` / `S->>E: new Enrollment(student, course)` | The enrollment is created **before** the course is checked, so an `Enrollment` object exists even when the course is closed; creation belongs on the open path only. | Move the `create`/`new` pair inside the open branch of the `alt`, after `isOpen()` has answered. |

**2. The corrected diagram**

```mermaid
sequenceDiagram
    actor User
    participant S as service: EnrollmentService
    participant C as course: Course
    User->>S: enroll(student, course)
    S->>C: isOpen()
    C-->>S: open?
    alt course is open
        create participant E as enrollment: Enrollment
        S->>E: new Enrollment(student, course)
        S->>C: addStudent(student)
        S-->>User: enrollment
    else course is closed
        S-->>User: undefined
    end
```