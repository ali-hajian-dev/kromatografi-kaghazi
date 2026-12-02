// خط زمان اصلی: شش پردهٔ پیوسته (۸۹ ثانیه)
export const TOTAL = 89;
/** زمان شروع هر پرده */
export const SC = [0, 11, 21, 34, 55, 74, 89];
export const DUR = [11, 10, 13, 21, 19, 15];
/** مدت ترنزیشن ورودی به هر پرده */
export const TR = [0, 1.2, 1.2, 1.2, 1.6, 1.2];

export const CHAPTERS = [
  { title: "تیتراژ آغازین", start: SC[0] },
  { title: "معمای علمی", start: SC[1] },
  { title: "ابزار و ایمنی", start: SC[2] },
  { title: "اجرای آزمایش", start: SC[3] },
  { title: "نمای میکروسکوپی", start: SC[4] },
  { title: "کاربرد و پایان", start: SC[5] },
];
