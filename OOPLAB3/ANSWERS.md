# OOP Lab 3 — Inheritance in Practice

## Part 1 — Feel the Duplication

### 1.1 The New Requirement

**Question 1** — I edited **two** places: the `addCredits()` of `Student` and the `addCredits()` of `GraduateStudent` — the rule had to be written twice because the method itself is duplicated. With exchange students and doctoral students, each in its own copied class, it would be **four** places (one per class), and the fifth class added tomorrow would forget it.

## Part 2 — Refactor With `extends`

**Prediction 1** — `true true true` / `Awa (S-001): 18 credits` / `Fatou (G-001): 15 credits`. The first line changes because `GraduateStudent` no longer has its own limit: `fatou.addCredits(6)` now uses `Student`'s limit of 21, so 9 + 6 = 15 is accepted. `fatou.describe()` is `Student`'s version, so there is no advisor.

### 2.1 Experiment — The Order of Construction

**Question 2** — The underline on `this.advisor` reads:

```text
'super' must be called before accessing 'this' in the constructor of a derived class.
```

(ts(17009))

**Prediction 2** — It does **not** run "as it did with `private`". It stops immediately with:

```text
ReferenceError: Must call super constructor in derived class before accessing 'this' or returning from derived constructor
```

**Question 3** — Because `this` is the **whole** object, and the whole object only exists once its base part has been built. Before `super(...)` runs, there is no `Student` inside the `GraduateStudent`: the fields the base constructor initialises and the base part of the prototype chain are not there yet, so writing `this.advisor` would be writing onto an object that is not finished. That is a fact about how the object is created, not about who may read a field — which is why JavaScript itself enforces it (a `ReferenceError` at runtime) while `private` is only a compile-time check.

### 2.2 Experiment — Private Stays Private

**Question 4** — The error is:

```text
Property 'name' is private and only accessible within class 'Student'.
```

(ts(2341))

The object does contain a `name`, but `private` is a rule about **where the code is written**, not about where the data lives: only code written inside the body of `Student` may touch `this.name`. `describe()` in `GraduateStudent` is written in another class, so it is outside, even though it is a subclass. A subclass is not a special guest of its parent's private members.

## Part 3 — Override Only What Differs

### 3.2 Experiment — Why `override` Matters

**Question 5** — Renaming to `describ` with `override` gives:

```text
This member cannot have an 'override' modifier because it is not declared in the base class 'Student'. Did you mean 'describe'?
```

(ts(4113)) — the compiler suggests the existing name `describe`.

**Prediction 3** — With the typo and no `override`, there is no red underline, and `fatou.describe()` prints:

```text
Fatou (G-001): 15 credits
```

The typo'd `describ()` is a brand-new method that nothing ever calls; the real `describe()` is simply inherited from `Student`, so the advisor disappears from the output.

**Question 6** — The `override` keyword protects you from exactly this: it forces the compiler to check that the method really does override a member of a base class, so a typo — or a base method that was renamed or deleted — becomes a compile error instead of a silent, never-called method.

### 3.3 Specialise the Credit Limit

**Prediction 4** — First line `true true false`: Fatou now has her own limit of 12, so 9 is accepted and 9 + 6 = 15 is refused. Last line `false false`: both `2.5` additions are rejected by the whole-number rule in `Student`. (Fatou's description also carries the advisor again.)

**Question 7** — `addCredits()` runs **only** the version written in `Student`, but the call `this.getCreditLimit()` inside it is resolved on the **actual object**, which is a `GraduateStudent`, so the overriding version returning `12` runs. That is dynamic dispatch: one implementation, and the varying part supplied by the subclass.

**Question 8** — **One** place: inside `Student.addCredits()`. In Question 1 the same rule lived in two places (two classes), and would live in four with four copied classes: the duplication is gone, so a future change to the rule is a one-line edit.

### 3.4 One List, Two Kinds of Students

**Prediction 5** — Yes, Fatou's line still includes her advisor: `Fatou (G-001): 9 credits, advisor: Dr. Diop`. The variable has the type `Student`, but the call `student.describe()` runs the method of the object actually stored, which is a `GraduateStudent`.

## Part 4 — When Inheritance Goes Wrong

**Prediction 6** — No red underlines: `oop` is a `Course`, and because `Course extends StudentList`, `add()` and `clear()` are inherited **public members of Course**. The two counts are **5** and then **0**.

**Question 9** — The four lines broke both rules: `oop.add("Awa")` put a **duplicate** in the course, `oop.add("Intruder")` pushed the course to **5 students** although the capacity is 3, and `oop.clear()` wiped the whole enrolment in one call. The compiler did not object because inheritance copies the parent's **public interface** into the child: `add()` and `clear()` are now part of what a `Course` can do, and the type checker has no way to know that those abilities should not be used. That is the meaning of "you cannot inherit a little": you take the whole surface, useful and dangerous alike.

### 4.1 Repair It With Composition

**Question 10** — The underline on `oop.add("Awa")` reads:

```text
Property 'add' does not exist on type 'Course'.
```

(ts(2339); `clear()` gives the same message.)

**Prediction 7** — It does **not** run as `private` violations did. It stops with:

```text
TypeError: oop.add is not a function
```

**Question 11** — With inheritance, `add` really was on the object (through the prototype chain); the "protection" was only a compile-time refusal, and erasing the type erased the protection. With composition, a `Course` object simply has no `add` member at all: the only route to `StudentList.add` is through `this.students`, which is private to `Course` and therefore unreachable from outside. So the object at runtime is genuinely incapable of the operation — the protection is in the shape of the object, not in a check the compiler performs.

## Part 5 — Keeping the Parent's Promises

### 5.1 A Broken Promise

**Prediction 8** — `false` then `true`. After `endRegistrationPeriod`, `oop` is closed and refuses the late student, while `seminar` — whose `closeRegistration()` does nothing — still accepts them.

**Question 12** — **`AlwaysOpenCourse`** is at fault; `endRegistrationPeriod` only used the promise `Course` makes. The rule broken: a subclass must keep its parent's promises — after `closeRegistration()` has returned, any caller is entitled to assume `enroll()` will refuse, and `AlwaysOpenCourse` silently breaks that guarantee.

### 5.2 A Legitimate Specialisation

**Question 13** — Two reasons:

1. **To reuse the parent's rules instead of duplicating them.** The registration-closed check, the duplicate check and the capacity check live in one place, so `LabCourse` automatically obeys any future change to them (the same argument as Questions 1 and 8).
2. **To keep the object consistent.** The private list may only be modified by `Course`'s own code, so every invariant it maintains — no duplicates, count never above capacity, nothing added after closing — stays true. Adding the student "by hand" from the subclass would mean reaching into the parent's private data, which is impossible, and re-implementing the checks, which would drift.

**Question 14** — Because `LabCourse` is **stricter, not looser**. `enroll()` never promised "every student you ask about will be accepted"; what it promised is "`true` means the student is now enrolled, and `false` means they are not — and nothing is added when the parent's rules forbid it". `LabCourse` refusing more students keeps that promise intact: nobody who the parent would refuse gets in, and every `true` is still a real enrolment. `AlwaysOpenCourse` breaks it the other way round: it returns `true` where the parent's promise said "refused", which is exactly what callers rely on.

## Part 6 — Decide

| Design | Is-a? | Substitutable? | Stable? | Verdict |
|---|---|---|---|---|
| `GraduateStudent extends Student` | Yes — a graduate student is a student | Yes — everywhere a `Student` is expected it behaves like one; its differences are refinements of `describe()` and the credit limit | Yes — students change for student reasons, and every change to `Student` is a change that applies to graduate students too | **Use inheritance** |
| `Course extends StudentList` | No — a course is not a kind of list, it **has** a list of students | No — used where a `StudentList` is expected, a `Course` accepts `add()` and `clear()`, which destroy the course's own rules | No — `StudentList` changes for list reasons (say, ordering) and `Course` for registration reasons | **Use composition** |
| `AlwaysOpenCourse extends Course` | Arguably yes — it is still a course | **No** — a caller who closed registration then enrolls and gets `true` sees behaviour the parent promised could not happen | Weak: the only thing that varies is a policy, not the nature of the object | **No inheritance** — make "always open" a configuration value (a constructor parameter or a policy object) of `Course`, so the rule stays in one place |
| `LabCourse extends Course` | Yes — a lab course is a course | Yes — it refuses more, but never accepts what the parent refuses, and it never bypasses the parent's rules (`super.enroll`) | Yes | **Use inheritance** |

**Question 15** — **No.** The **is-a** test fails first: a teaching assistant is not a kind of student — they are a student who has taken on a **role** for one year, and the same person stops being a TA and goes back to being an ordinary student. The **stability** test then confirms it: the "TA-ness" changes over the object's life, while a class should not. (Substitution would also be shaky: a `TeachingAssistant` where a `Student` is expected would carry grading powers that have nothing to do with being a student.)

Use **composition** instead: keep `TeachingAssistant` as a separate class that **has** a `Student` (or give `Student` an optional, temporary `taRole` object with the course it assists), plus an association between the TA and the `Course` they assist. The person's student data stays in `Student`; the temporary job stays in its own object.