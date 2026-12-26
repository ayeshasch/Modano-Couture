import { useState } from "react";
import { ToastData, ToastType } from "../components/common/Toast";

export function useToast() {
    const [toasts, setToasts] = useState<ToastData[]>([]);

    function toast(message: string, type: ToastType = "info") {
        const id = Date.now().toString();
        setToasts((prev) => [...prev, { id, message, type }]);
    }

    function remove(id: string) {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }

    return { toasts, toast, remove };
}