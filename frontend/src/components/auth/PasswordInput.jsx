import { Lock } from "lucide-react";
import Input from "../ui/Input";

export default function PasswordInput({ label = "Password", ...props }) {
    return <Input {...props} label={label} type="password" icon={Lock} />;
}
