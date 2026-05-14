import { createFileRoute } from "@tanstack/react-router";
import { EMRPage } from "@/pages/EMR";
export const Route = createFileRoute("/_app/emr")({ component: EMRPage });
