export type User = {
  id: string;
  name: string;
  email: string;
  company?: string;
  phone?: string;
};
export type Order = {
  id: string;
  planId: string;
  amount: number;
  status: string;
  createdAt?: string;
  paymentUrl?: string;
};
export type Subscription = {
  planId: string;
  status: string;
  currentPeriodEnd: string;
};
export type Account = {
  user: User;
  subscription: Subscription | null;
  orders: Order[];
};
export async function api<T>(path: string, data?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: data === undefined ? "GET" : "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-Eye-Requested-With": "XMLHttpRequest",
      },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    });
  } catch {
    throw new Error(
      "Не удалось связаться с сервером. Попробуйте ещё раз. / Could not reach the server.",
    );
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw new Error(
      translateError(result?.error) ||
        "Сервис временно недоступен. / Service temporarily unavailable.",
    );
  return result as T;
}

function translateError(message?: string): string | undefined {
  if (!message || document.documentElement.lang !== "ru") return message;
  const messages: Record<string, string> = {
    "Authentication required": "Войдите в кабинет, чтобы продолжить.",
    "Invalid credentials": "Проверьте email и пароль.",
    "Email already registered":
      "Такой email уже зарегистрирован. Попробуйте войти.",
    "Invalid phone": "Укажите телефон, например +7 999 123-45-67.",
    "Invalid name": "Проверьте имя: допустимы буквы, пробелы и дефис.",
    "Invalid email": "Проверьте адрес электронной почты.",
    "Password must be 12-128 characters":
      "Пароль должен содержать от 12 до 128 символов.",
    "Rate limit exceeded":
      "Слишком много попыток. Подождите минуту и попробуйте снова.",
    "CSRF validation failed": "Не удалось проверить запрос. Обновите страницу.",
    "Payments are disabled": "Оплата пока не подключена.",
    "Plan changes require agreement before the next period":
      "Смену команды согласуем перед следующим периодом. Напишите студии.",
    "Resolve your existing order before changing the plan":
      "Сначала нужно проверить предыдущий заказ. Напишите студии.",
    "Order registration is being checked. Contact the studio before retrying.":
      "Регистрация заказа проверяется. Свяжитесь со студией перед повторной оплатой.",
    "Could not confirm order registration. Contact the studio before retrying.":
      "Банк не подтвердил регистрацию заказа. Напишите студии — повторно оплачивать пока не нужно.",
  };
  return (
    messages[message] ||
    "Не удалось выполнить запрос. Попробуйте позже или напишите студии."
  );
}
