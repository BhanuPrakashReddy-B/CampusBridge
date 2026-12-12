import api from "./api";

export const getResumeServiceStatus = async () => {
    const response = await api.get("/resume/status");
    return response.data;
};

export const analyzeResume = async ({ file, jobDescription, useAI }) => {
    const form = new FormData();
    form.append("resume", file);
    form.append("job_description", jobDescription);
    form.append("use_ai", String(useAI));
    const response = await api.post("/resume/analyze", form, {
        timeout: 200000
    });
    return response.data;
};
