import { NavLink } from "react-router-dom";
import { useUnreadNotifications } from "../../hooks/useNotifications";
import { cn } from "../../utils/cn";

export default function SidebarItem({
    item,
    collapsed = false,
    onClick
}) {
    const Icon = item.icon;
    const { data: unread = 0 } = useUnreadNotifications();
    const count = item.path === "/notifications" ? unread : 0;

    return (
        <NavLink
            to={item.path}
            end={item.end}
            onClick={onClick}
            title={collapsed ? item.label : undefined}
            aria-label={count ? `${item.label}, ${count} unread` : item.label}
            className={({ isActive }) =>
                cn(
                    "group relative flex min-h-11 items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-medium transition-all duration-200",
                    collapsed && "justify-center px-2",
                    isActive
                        ? "bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-950/40 ring-1 ring-white/15"
                        : "text-indigo-100 hover:bg-white/10 hover:text-white"
                )
            }
        >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
            <Icon
                size={19}
                className={cn(
                    "shrink-0 transition-transform group-hover:scale-105",
                    item.iconColor
                )}
            />
            </span>

            {!collapsed && (
                <span className="min-w-0 flex-1 truncate">
                    {item.label}
                </span>
            )}
            {count > 0 && <span className={cn("rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white", collapsed && "absolute right-0 top-0")}>{count > 99 ? "99+" : count}</span>}
        </NavLink>
    );
}