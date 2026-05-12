import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useLocation } from "wouter";
import { User } from "@workspace/api-client-react";
import { setAuthTokenGetter } from "@workspace/api-client-react/custom-fetch";

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
}

interface AuthContextType extends AuthState {
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
  });

  useEffect(() => {
    const storedToken = localStorage.getItem("gst_token");
    const storedUser = localStorage.getItem("gst_user");

    if (storedToken && storedUser) {
      try {
        const user = JSON.parse(storedUser);
        setState({ user, token: storedToken, isLoading: false });
        setAuthTokenGetter(() => storedToken);
      } catch (e) {
        localStorage.removeItem("gst_token");
        localStorage.removeItem("gst_user");
        setState({ user: null, token: null, isLoading: false });
        setAuthTokenGetter(() => null);
      }
    } else {
      setState({ user: null, token: null, isLoading: false });
      setAuthTokenGetter(() => null);
    }
  }, []);

  const login = (token: string, user: User) => {
    localStorage.setItem("gst_token", token);
    localStorage.setItem("gst_user", JSON.stringify(user));
    setState({ user, token, isLoading: false });
    setAuthTokenGetter(() => token);
  };

  const logout = () => {
    localStorage.removeItem("gst_token");
    localStorage.removeItem("gst_user");
    setState({ user: null, token: null, isLoading: false });
    setAuthTokenGetter(() => null);
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
