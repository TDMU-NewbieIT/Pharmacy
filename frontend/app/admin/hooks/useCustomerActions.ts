export interface User {
  customerID?: string;
  name: string;
  email: string;
  role: "admin" | "user";
  createdAt: string;
  phone?: string;
  city?: string;
}

export interface CustomerPayload {
  name: string;
  email: string;
  role: "admin" | "user";
  phone?: string;
  city?: string;
}

const useCustomerActions = () => {
  const fetcher = async (url: string, method: string, data?: CustomerPayload) => {
      const res = await fetch(url, {
          method: method,
          headers: {
              "Content-Type": "application/json",
          },
          body: data ? JSON.stringify(data) : undefined,
          credentials: "include"
      });

      if (!res.ok) {
          const error = await res.json().catch(() => ({ message: `Server error: ${res.status}` }));
          throw new Error(error.message || "Đã xảy ra lỗi");
      }
      return res.json();
  };

  const addCustomer = (payload: CustomerPayload) => {
      return fetcher("http://localhost:5000/api/users", "POST", payload);
  };

  const updateCustomer = (id: string, payload: CustomerPayload) => {
      return fetcher(`http://localhost:5000/api/users/${id}`, "PUT", payload);
  };

  const deleteCustomer = (id: string) => {
      return fetcher(`http://localhost:5000/api/users/${id}`, "DELETE");
  };

  return { addCustomer, updateCustomer, deleteCustomer };
};

export default useCustomerActions;