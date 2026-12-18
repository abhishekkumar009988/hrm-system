import { ThemeProvider } from "@/components/common/ThemeProvider";
import { AdminLayout } from "@/components/layout/AdminLayout";

export default function Home() {
  return (
    <ThemeProvider>
      <AdminLayout />
    </ThemeProvider>
  );
}
