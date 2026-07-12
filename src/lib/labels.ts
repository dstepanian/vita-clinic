// Armenian labels for enum-like string fields

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Ադմինիստրատոր",
  DOCTOR: "Բժիշկ",
  RECEPTIONIST: "Ընդունարան",
  NURSE: "Բուժքույր",
};

export const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Գրանցված",
  ARRIVED: "Ժամանել է",
  IN_PROGRESS: "Ընթացքի մեջ",
  COMPLETED: "Ավարտված",
  CANCELLED: "Չեղարկված",
  NO_SHOW: "Չի ներկայացել",
};

export const APPOINTMENT_STATUS_COLORS: Record<string, string> = {
  SCHEDULED: "bg-blue-100 text-blue-800",
  ARRIVED: "bg-amber-100 text-amber-800",
  IN_PROGRESS: "bg-purple-100 text-purple-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-100 text-gray-600",
  NO_SHOW: "bg-red-100 text-red-800",
};

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  UNPAID: "Չվճարված",
  PARTIAL: "Մասնակի",
  PAID: "Վճարված",
  CANCELLED: "Չեղարկված",
};

export const INVOICE_STATUS_COLORS: Record<string, string> = {
  UNPAID: "bg-red-100 text-red-800",
  PARTIAL: "bg-amber-100 text-amber-800",
  PAID: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-100 text-gray-600",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: "Կանխիկ",
  CARD: "Քարտ",
  TRANSFER: "Փոխանցում",
};

export const LAB_STATUS_LABELS: Record<string, string> = {
  ORDERED: "Պատվիրված",
  IN_PROGRESS: "Ընթացքի մեջ",
  COMPLETED: "Ավարտված",
  CANCELLED: "Չեղարկված",
};

export const LAB_STATUS_COLORS: Record<string, string> = {
  ORDERED: "bg-blue-100 text-blue-800",
  IN_PROGRESS: "bg-amber-100 text-amber-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-100 text-gray-600",
};

export const LAB_FLAG_LABELS: Record<string, string> = {
  NORMAL: "Նորմա",
  LOW: "Ցածր",
  HIGH: "Բարձր",
};

export const GENDER_LABELS: Record<string, string> = {
  MALE: "Արական",
  FEMALE: "Իգական",
};

export const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  IN: "Մուտք",
  OUT: "Ելք",
  ADJUST: "Ճշգրտում",
};

export const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const MONTH_NAMES = [
  "Հունվար", "Փետրվար", "Մարտ", "Ապրիլ", "Մայիս", "Հունիս",
  "Հուլիս", "Օգոստոս", "Սեպտեմբեր", "Հոկտեմբեր", "Նոյեմբեր", "Դեկտեմբեր",
];

export const WEEKDAY_NAMES_SHORT = ["Կիր", "Երկ", "Երք", "Չրք", "Հնգ", "Ուրբ", "Շբթ"];
