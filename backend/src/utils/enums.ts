export enum UserRole {
  ADMIN = 'ADMIN',
  LAWYER = 'LAWYER',
  SECRETARY = 'SECRETARY',
}

export enum AttachableType {
  CASE = 'CASE',
  FEE = 'FEE',
  POA = 'POA',
  CLIENT = 'CLIENT', // appended last: matches the ENUM order in the SQL migration
  EXPENSE = 'EXPENSE',
}

export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
}

export enum ExpenseEntityType {
  CASE = 'CASE',
  COMPANY = 'COMPANY',
}