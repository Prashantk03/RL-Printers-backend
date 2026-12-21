# RL Printers – Backend API

The backend service for **RL Printers**, a printing services management platform. Built using Node.js, Express, TypeScript, and MongoDB, it provides REST APIs for authentication, customer management, enquiries, file uploads, quotations, and order management.

## Live API

🌐 **Backend:** https://rl-printers-backend.onrender.com

**API Base URL:**

```text
https://rl-printers-backend.onrender.com/api
```

## Features

### Authentication & Authorization
- Customer registration and login.
- JWT-based authentication.
- Password hashing and verification.
- Role-based authorization for customers and administrators.
- Email OTP verification during registration.
- Email change verification.
- OTP expiry and resend cooldown.
- OTP attempt limits.

### Customer Management
- Create and manage customer accounts.
- Retrieve customer profile information.
- Update customer details.
- Change account password.
- Manage customer-related information.

### Enquiry Management
- Accept enquiries from registered and guest customers.
- Store printing requirements.
- Support preset and custom printing dimensions.
- Support measurement units such as inches, centimetres, feet, and metres.
- Optional design file uploads.
- Validate enquiry data and uploaded files.
- Store uploaded files using Cloudinary.
- Retrieve enquiry details for administration.

### Quotation Management
- Create quotations for customer enquiries.
- Save quotations as drafts.
- Send quotations to customers.
- Manage quotation details and line items.
- Track quotation acceptance.

### Order Management
- Create orders from accepted quotations.
- Preserve quotation line items and total amounts.
- Manage order information and status.
- Retrieve order details for customers and administrators.

### Email Notifications
- Customer enquiry acknowledgement emails.
- Administrator enquiry notifications.
- Quotation-related email communication.
- Registration and email-change OTP emails.

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| TypeScript | Type safety |
| MongoDB | Database |
| Mongoose | ODM |
| JWT | Authentication |
| bcrypt | Password hashing |
| Brevo | Transactional emails |
| Cloudinary | File storage |
| Multer | File upload handling |
| dotenv | Environment configuration |
| CORS | Cross-origin access control |

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Compiles TypeScript into JavaScript |
| `npm start` | Starts the compiled production application |

## API Routes

The application exposes the following main API route groups:

| Route | Purpose |
|---|---|
| `/api/auth` | Authentication, registration and OTP verification |
| `/api/orders` | Order management |
| `/api/customers` | Customer management |
| `/api/settings` | Customer account settings |
| `/api/enquiries` | Enquiry submission and management |
| `/api/quotations` | Quotation management |
| `/api/customer/dashboard` | Customer dashboard data |
| `/api/customer/quotations` | Customer quotation access |
| `/api/test-email` | Email service testing |

All API endpoints are accessed through the backend base URL.

## File Upload System

Cloudinary is used for storing customer-uploaded design files.

Supported file formats:
- PDF
- JPG / JPEG
- PNG
- WEBP

Upload restrictions:
- Maximum file size: 10 MB.
- One attachment per enquiry.
- File type validation through Multer.
- Uploaded file information is stored with the enquiry.

## OTP Verification

The OTP verification system includes:
- Secure OTP generation and verification.
- HMAC-SHA256-based OTP protection.
- Five-minute OTP expiry.
- Sixty-second resend cooldown.
- Maximum five verification attempts.
- OTP consumption after successful verification.
- User ownership checks during email change verification.

## Database

MongoDB is used as the primary database, with Mongoose handling schemas, models, and database operations.

Core data entities include:
- Users
- Customers
- Enquiries
- Quotations
- Orders

## Deployment

The backend is deployed on **Render**.

Production configuration:

| Setting | Value |
|---|---|
| Service | RL-Printers-backend |
| Runtime | Node.js |
| Build Command | `npm install && npm run build` |
| Start Command | `npm start` |
| Environment | Render environment variables |
| Database | MongoDB |
| File Storage | Cloudinary |
| Email Provider | Brevo |

The backend uses the `PORT` environment variable supplied by the hosting platform.

## Security Considerations

- JWT-based authentication.
- Password hashing.
- Role-based access control.
- Environment-based secret management.
- CORS configuration.
- OTP expiry and verification limits.
- File upload validation.
- Server-side request validation.

---

**RL Printers** – Professional Printing Solutions.

Backend developed using Node.js, Express, TypeScript, and MongoDB.
