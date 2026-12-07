import { createFileRoute } from "@tanstack/react-router";
import { AdvisorApp } from "@/components/advisor/advisor-app";

export const Route = createFileRoute("/")({ component: AdvisorApp });
