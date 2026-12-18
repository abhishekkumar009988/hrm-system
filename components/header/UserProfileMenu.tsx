"use client";

import { ChevronDown, LayoutDashboard, Settings, Shield, Users } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface UserProfileMenuProps {
  onNavigate: (id: string) => void;
}

export function UserProfileMenu({ onNavigate }: UserProfileMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full border border-border/70 bg-muted/40 py-1 pr-2.5 pl-1 transition-all hover:border-border hover:bg-accent focus:outline-none cursor-pointer">
        <Avatar size="default" className="size-8 ring-1 ring-primary/20">
          <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
            AM
          </AvatarFallback>
        </Avatar>
        <div className="hidden flex-col text-left leading-tight sm:flex">
          <span className="text-[13px] font-semibold text-foreground">
            Alex Morgan
          </span>
          <span className="text-[11px] text-muted-foreground">
            HR Director
          </span>
        </div>
        <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="py-1.5">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-foreground">
                Alex Morgan
              </span>
              <span className="text-[11px] font-normal text-muted-foreground">
                alex.morgan@nexahr.io
              </span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => onNavigate("dashboard")}
            className="cursor-pointer"
          >
            <LayoutDashboard className="size-4" />
            Dashboard
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onNavigate("hrm-employee-management")}
            className="cursor-pointer"
          >
            <Users className="size-4" />
            Employee Management
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onNavigate("admin-roles")}
            className="cursor-pointer"
          >
            <Shield className="size-4" />
            Roles &amp; Access
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => onNavigate("admin-system-settings")}
            className="cursor-pointer"
          >
            <Settings className="size-4" />
            System Settings
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
