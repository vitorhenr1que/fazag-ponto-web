// src/services/api.ts
import axios from "axios";

export const api = axios.create({
  baseURL: "http://192.168.0.6:3333",
  timeout: 15000,
});

// Opcional: interceptor simples pra depurar erros
api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Se quiser logar mais detalhes:
    // console.log("API ERROR:", err?.response?.data || err.message);
    return Promise.reject(err);
  }
);