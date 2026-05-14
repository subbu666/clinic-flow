import { createFileRoute } from "@tanstack/react-router";
import { DoctorsPage } from "@/pages/Doctors";
export const Route = createFileRoute("/_app/doctors")({ component: DoctorsPage });
