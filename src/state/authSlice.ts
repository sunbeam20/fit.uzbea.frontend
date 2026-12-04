import { createSlice, PayloadAction, createAsyncThunk } from "@reduxjs/toolkit";

export interface User {
  id: number;
  userId?: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  password?: string;
  status: string;
  role_id: number; // Changed from 'role' to 'role_id'
  created_at?: string; // For backward compatibility
  updated_at?: string; // For backward compatibility
  Roles: {
    id: number;
    name: string;
  }
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  initialized: boolean;
  error: string | null;
}

// Async thunk to fetch user data
export const fetchUserData = createAsyncThunk(
  "auth/fetchUserData",
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        return rejectWithValue("No token found");
      }

      const base =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        "http://127.0.0.1:3001/api";
      const response = await fetch(`${base}/auth/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch user data");
      }

      const data = await response.json();
      return data?.user ?? data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch user");
    }
  }
);

// Check for token in localStorage
const getInitialToken = () => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
};

const getInitialUser = (): User | null => {
  if (typeof window === "undefined") return null;
  const userStr = localStorage.getItem("user");
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch (error) {
      console.error("Error parsing stored user:", error);
      return null;
    }
  }
  return null;
};

const initialState: AuthState = {
  user: getInitialUser(),
  token: getInitialToken(),
  isAuthenticated: !!getInitialToken(),
  isLoading: true,
  initialized: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: any; token: string }>
    ) => {
      const { user, token } = action.payload;

      const roleName =
        user?.Roles?.name ||
        (typeof user?.role === "string" ? user.role : "") ||
        "";
      const roleId =
        Number(user?.role_id ?? user?.Roles?.id ?? 0) || 0;

      const normalizedUser: User = {
        id: user.id,
        name: user.name,
        email: user.email,
        role_id: roleId,
        status: user.status || "Active",
        created_at: user.createdAt || user.created_at,
        updated_at: user.updatedAt || user.updated_at,
        phone: user.phone,
        address: user.address,
        userId: user.userId || user.user_id,
        Roles: {
          id: roleId || user?.Roles?.id || 0,
          name: roleName,
        },
      };

      state.user = normalizedUser;
      state.token = token;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.initialized = true;
      state.error = null;

      if (typeof window !== "undefined") {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(normalizedUser));
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.initialized = true;
      state.error = null;

      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
        if (typeof window !== "undefined") {
          localStorage.setItem("user", JSON.stringify(state.user));
        }
      }
    },
    setInitialized: (state) => {
      state.initialized = true;
      state.isLoading = false;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserData.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchUserData.fulfilled, (state, action) => {
        const user = action.payload;
        const roleName = user?.Roles?.name || "";
        const roleId = Number(user?.role_id ?? user?.Roles?.id ?? 0) || 0;
        const normalizedUser: User = {
          id: user.id,
          name: user.name,
          email: user.email,
          role_id: roleId,
          status: user.status || "Active",
          created_at: user.createdAt || user.created_at,
          updated_at: user.updatedAt || user.updated_at,
          phone: user.phone,
          address: user.address,
          userId: user.userId || user.user_id,
          Roles: {
            id: roleId || user?.Roles?.id || 0,
            name: roleName,
          },
        };

        state.isLoading = false;
        state.user = normalizedUser;
        state.isAuthenticated = true;
        state.initialized = true;
        state.error = null;

        if (typeof window !== "undefined") {
          localStorage.setItem("user", JSON.stringify(normalizedUser));
        }
      })
      .addCase(fetchUserData.rejected, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.initialized = true;
        state.error = action.payload as string;

        if (typeof window !== "undefined") {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
        }
      });
  },
});

export const {
  setCredentials,
  logout,
  setLoading,
  updateUser,
  setInitialized,
  clearError,
} = authSlice.actions;

export default authSlice.reducer;
