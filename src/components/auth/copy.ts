/** design.md 5.2. */
import type { AuthErrorKey } from "./logic";

export const AUTH_ERRORS: Record<AuthErrorKey, [uz: string, en: string]> = {
  "empty-name": ["Ismingizni yozing.", "Enter your name."],
  "bad-email": [
    "Pochta manzilini to‘liq yozing, masalan ism@mail.uz.",
    "Enter a full email address, such as name@mail.uz.",
  ],
  "empty-password": ["Parolingizni yozing.", "Enter your password."],
  "short-password": ["Parol kamida 8 ta belgidan iborat bo‘lsin.", "Use at least 8 characters."],
  "weak-password": [
    "Bu parolni topish oson. Boshqasini tanlang.",
    "This password is easy to guess. Choose another one.",
  ],
  "same-password": [
    "Yangi parol avvalgisidan farq qilsin.",
    "The new password must differ from the old one.",
  ],
  "wrong-login": ["Pochta yoki parol noto‘g‘ri.", "The email or password is wrong."],
  "not-confirmed": [
    "Avval pochtangizga kelgan havola orqali hisobni tasdiqlang.",
    "First confirm your account with the link we emailed.",
  ],
  "too-many": [
    "Urinishlar ko‘payib ketdi. Bir necha daqiqadan keyin qayta urining.",
    "Too many attempts. Try again in a few minutes.",
  ],
  "dead-link": [
    "Bu havolaning muddati o‘tgan. Yangisini so‘rang.",
    "This link has expired. Ask for a new one.",
  ],
  failed: [
    "Bajarilmadi. Internetni tekshirib, qayta urinib ko‘ring.",
    "That did not work. Check your connection and try again.",
  ],
};
