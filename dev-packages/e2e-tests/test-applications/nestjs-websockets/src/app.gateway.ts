import { UseFilters } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway, WsException } from '@nestjs/websockets';
import * as MyTraceLight from '@mytracelight/nestjs';
import { MyTraceLightGlobalFilter } from '@mytracelight/nestjs/setup';

@UseFilters(new MyTraceLightGlobalFilter())
@WebSocketGateway()
export class AppGateway {
  @SubscribeMessage('test-exception')
  handleTestException() {
    throw new Error('This is an exception in a WebSocket handler');
  }

  @SubscribeMessage('test-ws-exception')
  handleWsException() {
    throw new WsException('Expected WebSocket exception');
  }

  @SubscribeMessage('test-manual-capture')
  handleManualCapture() {
    try {
      throw new Error('Manually captured WebSocket error');
    } catch (e) {
      MyTraceLight.captureException(e);
    }
    return { event: 'capture-response', data: { success: true } };
  }
}

@WebSocketGateway({ namespace: '/events' })
export class EventsGateway {
  @SubscribeMessage('test-transaction')
  handleTestTransaction() {
    return { event: 'test-transaction-response', data: { success: true } };
  }

  @SubscribeMessage('test-transaction-error')
  handleTestTransactionError() {
    throw new Error('WebSocket handler failed');
  }
}
