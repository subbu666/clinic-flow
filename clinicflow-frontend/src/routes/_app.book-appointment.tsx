import { createFileRoute } from "@tanstack/react-router";
import { BookAppointmentPage } from "@/pages/BookAppointment";
export const Route = createFileRoute("/_app/book-appointment")({ component: BookAppointmentPage });
