import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

export default function Card({
    children,
    hoverable = false,
    animated = false,
    className,
    ...props
}) {
    return (
        <motion.div
            initial={animated ? { opacity: 0, y: 12 } : false}
            animate={animated ? { opacity: 1, y: 0 } : undefined}
            whileHover={hoverable ? { y: -3 } : undefined}
            transition={{ duration: 0.25 }}
            className={cn(
                "card-surface min-w-0 max-w-full theme-transition",
                hoverable && "hover:shadow-card-hover hover:border-brand-300 dark:hover:border-brand-700",
                className
            )}
            {...props}
        >
            {children}
        </motion.div>
    );
}