import { Pipe, PipeTransform } from '@angular/core';
import { API_BASE_URL } from '../../environments/environment';

/** Product images are served by the backend (/images/products/...); absolute URLs pass through. */
@Pipe({ name: 'imgUrl' })
export class ImgUrlPipe implements PipeTransform {
  transform(url?: string | null): string {
    if (!url) return '';
    return url.startsWith('/') ? `${API_BASE_URL}${url}` : url;
  }
}
