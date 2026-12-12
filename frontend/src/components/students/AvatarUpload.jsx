import { useRef } from "react";
import { Camera, Trash2 } from "lucide-react";

import toast from "react-hot-toast";

import {
    useUploadAvatar,
    useRemoveAvatar
} from "../../hooks/useStudents";

import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import Card from "../ui/Card";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

export default function AvatarUpload({ student }) {
    const inputRef = useRef(null);

    const uploadMutation = useUploadAvatar();
    const removeMutation = useRemoveAvatar();

    const isBusy =
        uploadMutation.isPending ||
        removeMutation.isPending;

    // ---------------- HANDLE FILE SELECTION ----------------

    const handleFileChange = (event) => {
        const file = event.target.files?.[0];

        event.target.value = "";

        if (!file) return;

        if (!ALLOWED_TYPES.includes(file.type)) {
            toast.error("Only JPG, PNG and WEBP images are allowed");
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            toast.error("Image size must not exceed 5 MB");
            return;
        }

        uploadMutation.mutate(file);
    };

    // ---------------- REMOVE PROFILE PICTURE ----------------

    const handleRemove = () => {
        removeMutation.mutate();
    };

    return (
        <Card className="feature-panel p-5 sm:p-6">
            <h2 className="mb-5 text-lg font-bold">
                Profile Picture
            </h2>

            <div className="flex flex-col items-center gap-5 sm:flex-row">
                <Avatar
                    src={student.avatar}
                    name={student.name}
                    size="xl"
                />

                <div className="space-y-3">
                    <input
                        ref={inputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileChange}
                        className="hidden"
                    />

                    <div className="flex flex-wrap gap-3">
                        <Button
                            leftIcon={<Camera size={17} />}
                            loading={uploadMutation.isPending}
                            disabled={isBusy}
                            onClick={() => inputRef.current?.click()}
                        >
                            Upload Photo
                        </Button>

                        {student.avatar && (
                            <Button
                                variant="outline"
                                leftIcon={<Trash2 size={17} />}
                                loading={removeMutation.isPending}
                                disabled={isBusy}
                                onClick={handleRemove}
                            >
                                Remove
                            </Button>
                        )}
                    </div>

                    <p className="text-xs text-muted">
                        JPG, PNG or WEBP. Maximum 5 MB.
                    </p>
                </div>
            </div>
        </Card>
    );
}