import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Handshake, Users, FlaskConical, Truck, Landmark, Sprout, FileText, Smartphone } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import { useTrade } from "@/lib/store";

const items = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Deal Workspace", url: "/deals", icon: Handshake },
  { title: "Suppliers", url: "/suppliers", icon: Users },
  { title: "QC Inspection", url: "/qc", icon: FlaskConical },
  { title: "Logistics", url: "/logistics", icon: Truck },
  { title: "Credit", url: "/credit", icon: Landmark },
  { title: "Spec", url: "/spec", icon: FileText, Smartphone },
  { title: "Field", url: "/field", icon: Smartphone },
] as const;

export function AppSidebar() {
  const { state } = useSidebar();
  const { t } = useTrade();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const active = (u: string) => (u === "/" ? path === "/" : path.startsWith(u));
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-1 py-1">
          <div className="grid size-7 shrink-0 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground"><Sprout className="size-4" /></div>
          {state === "expanded" && (
            <div className="leading-tight">
              <div className="text-sm font-semibold">TechCoop</div>
              <div className="text-[10px] uppercase tracking-widest text-sidebar-foreground/60">Trade OS</div>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((i) => (
                <SidebarMenuItem key={i.url}>
                  <SidebarMenuButton asChild isActive={active(i.url)} tooltip={t(i.title)}>
                    <Link to={i.url}><i.icon className="size-4" /><span>{t(i.title)}</span></Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
