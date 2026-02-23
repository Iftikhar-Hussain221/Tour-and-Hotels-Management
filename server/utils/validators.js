import { body } from "express-validator";

export const registerValidator = [
  body("username")
    .trim()
    .notEmpty()
    .withMessage("Username is required"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")

    // ❗ Reject if email contains any spaces
    .custom((value) => {
      if (/\s/.test(value)) {
        throw new Error("Email cannot contain spaces");
      }
      return true;
    })

    // ❗ Strict email pattern check
    .matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
    .withMessage("Please enter a valid email address"),

  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
];


export const loginValidator = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")

    .custom((value) => {
      if (/\s/.test(value)) {
        throw new Error("Email cannot contain spaces");
      }
      return true;
    })

    .matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
    .withMessage("Please enter a valid email address"),

  body("password")
    .notEmpty()
    .withMessage("Password is required"),
];
