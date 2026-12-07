import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

// Wraps every successful controller response in a consistent { data, meta }
// envelope, so the frontend never has to guess the response shape per-route.
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((result) => {
        // Controllers that already return { items, total, page, pageSize } for
        // paginated lists are passed through as data with the paging info in meta.
        if (result && typeof result === 'object' && 'items' in result && 'total' in result) {
          const { items, total, page, pageSize } = result as Record<string, unknown>;
          return { data: items as T, meta: { total, page, pageSize } };
        }
        return { data: result };
      }),
    );
  }
}
