export interface ApiResponse<T> {
  data: T;
  error: null;
}

export interface ApiError {
  data: null;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResult<T> = ApiResponse<T> | ApiError;

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
}

export interface TrialFilters {
  status?: string;
  category?: string;
  source?: string;
  search?: string;
  sort_by?: 'end_date' | 'created_at' | 'service_name';
  sort_order?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
}
