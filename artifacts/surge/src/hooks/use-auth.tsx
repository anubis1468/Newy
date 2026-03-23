import { createContext, useContext, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMe,
  getGetMeQueryKey,
  useLogin,
  useRegister,
  useLogout,
  AuthUser,
  LoginBody,
  RegisterBody,
  LoginMutationError,
  RegisterMutationError,
} from "@workspace/api-client-react";
import { useToast } from "@/components/ui/use-toast";

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (data: LoginBody) => Promise<void>;
  register: (data: RegisterBody) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user, isLoading, refetch } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      retry: false,
      staleTime: Infinity,
    }
  });

  const loginMutation = useLogin({
    mutation: {
      onSuccess: () => {
        refetch();
        navigate("/chat");
      },
      onError: (error: LoginMutationError) => {
        toast({
          title: "Login failed",
          description: error.data?.error || "Invalid credentials",
          variant: "destructive",
        });
      }
    }
  });

  const registerMutation = useRegister({
    mutation: {
      onSuccess: () => {
        refetch();
        navigate("/chat");
      },
      onError: (error: RegisterMutationError) => {
        toast({
          title: "Registration failed",
          description: error.data?.error || "Could not create account",
          variant: "destructive",
        });
      }
    }
  });

  const logoutMutation = useLogout({
    mutation: {
      onSuccess: () => {
        queryClient.setQueryData(getGetMeQueryKey(), null);
        queryClient.removeQueries({ queryKey: getGetMeQueryKey() });
        navigate("/login");
      }
    }
  });

  return (
    <AuthContext.Provider value={{
      user: user || null,
      isLoading,
      login: async (data) => { await loginMutation.mutateAsync({ data }); },
      register: async (data) => { await registerMutation.mutateAsync({ data }); },
      logout: async () => { await logoutMutation.mutateAsync(); }
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
