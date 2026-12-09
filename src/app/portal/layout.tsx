import { ClerkProvider } from "@clerk/nextjs";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      signInUrl="/portal/login"
      afterSignOutUrl="/portal/login"
    >
      {children}
    </ClerkProvider>
  );
}
