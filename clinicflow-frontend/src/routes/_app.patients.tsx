import { createFileRoute } from "@tanstack/react-router";
import { PatientsPage } from "@/pages/Patients";
export const Route = createFileRoute("/_app/patients")({ component: PatientsPage });
