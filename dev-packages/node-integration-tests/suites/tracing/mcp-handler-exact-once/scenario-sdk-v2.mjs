import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport, McpServer } from '@modelcontextprotocol/server';
import * as MyTraceLight from '@mytracelight/node';
import run from './run.cjs';

run({ Client, InMemoryTransport, McpServer, MyTraceLight });
