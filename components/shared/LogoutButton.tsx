"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { logout } from "./Navbar";

export function LogoutButton() {
  return (
    <Button variant="ghost" className="w-full justify-start" onClick={logout}>
      <LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión
    </Button>
  );
}
