import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

// Role-based auth: one login form, role decided by what's in the DB.
// Vendor accounts only work once Vendor.status === "APPROVED".
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
          include: { vendor: true },
        });
        if (!user) return null;

        const valid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!valid) return null;

        if (user.role === "VENDOR" && user.vendor?.status !== "APPROVED") {
          // Pending/rejected vendors can't log in to the dashboard yet.
          throw new Error("VENDOR_NOT_APPROVED");
        }

        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.role = (user as any).role;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = token.role;
        // token.sub is the User.id set by authorize(). /api/checkout needs it
        // so the buyer comes from the session rather than the request body.
        (session.user as any).id = token.sub;
      }
      return session;
    },
  },
};
