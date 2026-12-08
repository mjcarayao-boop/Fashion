
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello() {
    return {
      message: 'Fashion Store API is running successfully!',
      status: 'success',
      application: 'Fashion Store Backend',
      version: '1.0.0',
    };
  }
}
