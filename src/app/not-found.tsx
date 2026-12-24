import AppLayout from "./(app)/layout";
import { LostPage } from "@/components/site/LostPage";

export const metadata = { title: "Page not found", description: "This page does not exist.", robots: { index: false } };

export default function NotFound() { return <AppLayout><LostPage /></AppLayout>; }
