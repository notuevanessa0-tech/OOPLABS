class Course {
  private capacity = 30;
  private enrolledStudents: string[] = [];
  private registrationOpen = true;

  enroll(student: string): boolean {
    if (!this.registrationOpen) return false;
    if (this.enrolledStudents.includes(student)) return false;
    if (this.enrolledStudents.length >= this.capacity) return false;
    this.enrolledStudents.push(student);
    return true;
  }

  withdraw(student: string): boolean {
    const pos = this.enrolledStudents.indexOf(student);
    if (pos < 0) return false;
    this.enrolledStudents.splice(pos, 1);
    return true;
  }

  closeRegistration(): void {
    this.registrationOpen = false;
  }

  getEnrollmentCount(): number {
    return this.enrolledStudents.length;
  }
}

const oop = new Course();
const databases = new Course();

console.log(oop.enroll("Awa"), oop.enroll("Mamadou"), databases.enroll("Fatou"));
console.log(oop.getEnrollmentCount(), databases.getEnrollmentCount());

console.log(oop.enroll("Awa"));

oop.closeRegistration();
console.log(oop.enroll("Ousmane"));

console.log(oop.withdraw("Mamadou"));
console.log(oop.withdraw("Mamadou"));
console.log(oop.getEnrollmentCount());