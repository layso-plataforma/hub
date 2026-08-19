// ../../node_modules/.pnpm/@hono+node-server@2.1.0_hono@4.13.1/node_modules/@hono/node-server/dist/constants-BLSFu_RU.mjs
var X_ALREADY_SENT = "x-hono-already-sent";

// ../../node_modules/.pnpm/@hono+node-server@2.1.0_hono@4.13.1/node_modules/@hono/node-server/dist/index.mjs
import { Http2ServerRequest, constants } from "node:http2";
import { Readable } from "node:stream";
import { defineWebSocketHelper } from "hono/ws";
var RequestError = class extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "RequestError";
  }
};
var reValidRequestUrl = /^\/[!#$&-;=?-\[\]_a-z~]*$/;
var reDotSegment = /\/\.\.?(?:[/?#]|$)/;
var reValidHost = /^[a-z0-9._-]+(?::(?:[1-5]\d{3,4}|[6-9]\d{3}))?$/;
var buildUrl = (scheme, host, incomingUrl) => {
  const url = `${scheme}://${host}${incomingUrl}`;
  if (!reValidHost.test(host)) {
    const urlObj = new URL(url);
    if (urlObj.hostname.length !== host.length && urlObj.hostname !== (host.includes(":") ? host.replace(/:\d+$/, "") : host).toLowerCase()) throw new RequestError("Invalid host header");
    return urlObj.href;
  } else if (incomingUrl.length === 0) return url + "/";
  else {
    if (incomingUrl.charCodeAt(0) !== 47) throw new RequestError("Invalid URL");
    if (!reValidRequestUrl.test(incomingUrl) || reDotSegment.test(incomingUrl)) return new URL(url).href;
    return url;
  }
};
var toRequestError = (e) => {
  if (e instanceof RequestError) return e;
  return new RequestError(e.message, { cause: e });
};
var GlobalRequest = global.Request;
var Request$1 = class extends GlobalRequest {
  constructor(input, options) {
    if (typeof input === "object" && getRequestCache in input) {
      const hasReplacementBody = options !== void 0 && "body" in options && options.body != null;
      if (input[bodyConsumedDirectlyKey] && !hasReplacementBody) throw new TypeError("Cannot construct a Request with a Request object that has already been used.");
      input = input[getRequestCache]();
    }
    if (typeof options?.body?.getReader !== "undefined") options.duplex ??= "half";
    super(input, options);
  }
};
var newHeadersFromIncoming = (incoming) => {
  const headerRecord = [];
  const rawHeaders = incoming.rawHeaders;
  for (let i = 0, len = rawHeaders.length; i < len; i += 2) {
    const key = rawHeaders[i];
    if (key.charCodeAt(0) !== 58) headerRecord.push([key, rawHeaders[i + 1]]);
  }
  return new Headers(headerRecord);
};
var wrapBodyStream = Symbol("wrapBodyStream");
var byteExactEncodings = /* @__PURE__ */ new Set([
  "latin1",
  "binary",
  "hex",
  "base64",
  "base64url"
]);
var isByteExactEncoding = (encoding) => encoding === null || byteExactEncodings.has(encoding);
var bodyBufferedBeforeDisconnectKey = Symbol("bodyBufferedBeforeDisconnect");
var bodyBufferedLengthBeforeDisconnectKey = Symbol("bodyBufferedLengthBeforeDisconnect");
var toBufferChunk = (chunk, encoding) => Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding ?? "utf8");
var isRecoverableDisconnectedIncoming = (incoming) => !(incoming instanceof Http2ServerRequest) && !!incoming.complete && !!incoming.readableAborted && typeof incoming.read === "function" && isByteExactEncoding(incoming.readableEncoding);
var recordBodyBufferedBeforeDisconnect = (incoming) => {
  if (incoming.readableDidRead || !isRecoverableDisconnectedIncoming(incoming)) return;
  const incomingWithRecovery = incoming;
  incomingWithRecovery[bodyBufferedLengthBeforeDisconnectKey] ??= incoming.readableLength;
};
var readBodyBufferedBeforeDisconnect = (incoming, chunks) => {
  if (incoming.readableDidRead && !chunks || !isRecoverableDisconnectedIncoming(incoming)) return;
  const incomingWithRecovery = incoming;
  if (incomingWithRecovery[bodyBufferedBeforeDisconnectKey] !== void 0) return incomingWithRecovery[bodyBufferedBeforeDisconnectKey];
  let result;
  const errored = incoming.errored;
  if (errored && errored.code !== "ECONNRESET") result = errored;
  else if (incomingWithRecovery[bodyBufferedLengthBeforeDisconnectKey] !== void 0 && incoming.readableLength !== incomingWithRecovery[bodyBufferedLengthBeforeDisconnectKey]) result = newBodyUnusableError();
  else {
    const bodyChunks = chunks ?? [];
    const chunk = incoming.read();
    if (chunk !== null) bodyChunks.push(toBufferChunk(chunk, incoming.readableEncoding));
    const buffer = bodyChunks.length === 1 ? bodyChunks[0] : Buffer.concat(bodyChunks);
    result = buffer;
    const contentLength = incoming.headers["content-length"];
    if (typeof contentLength === "string" && /^\d+$/.test(contentLength)) {
      const expectedLength = Number(contentLength);
      if (Number.isSafeInteger(expectedLength) && buffer.length !== expectedLength) result = newBodyUnusableError();
    }
  }
  incomingWithRecovery[bodyBufferedBeforeDisconnectKey] = result;
  return result;
};
var enqueueBufferedBody = (controller, buffered) => {
  if (buffered instanceof Error) {
    controller.error(buffered);
    return;
  }
  if (buffered.length > 0) controller.enqueue(buffered);
  controller.close();
};
var newRequestFromIncoming = (method, url, headers, incoming, abortController) => {
  const init = {
    method,
    headers,
    signal: abortController.signal
  };
  if (method === "TRACE") {
    init.method = "GET";
    const req = new Request$1(url, init);
    Object.defineProperty(req, "method", { get() {
      return "TRACE";
    } });
    return req;
  }
  if (!(method === "GET" || method === "HEAD")) if ("rawBody" in incoming && incoming.rawBody instanceof Buffer) init.body = new ReadableStream({ start(controller) {
    controller.enqueue(incoming.rawBody);
    controller.close();
  } });
  else if (incoming[wrapBodyStream]) {
    let reader;
    init.body = new ReadableStream({ async pull(controller) {
      try {
        if (!reader) {
          const buffered = readBodyBufferedBeforeDisconnect(incoming);
          if (buffered !== void 0) {
            enqueueBufferedBody(controller, buffered);
            return;
          }
        }
        reader ||= Readable.toWeb(incoming).getReader();
        const { done, value } = await reader.read();
        if (done) controller.close();
        else controller.enqueue(value);
      } catch (error) {
        controller.error(error);
      }
    } });
  } else {
    const buffered = readBodyBufferedBeforeDisconnect(incoming);
    if (buffered !== void 0) init.body = new ReadableStream({ start(controller) {
      enqueueBufferedBody(controller, buffered);
    } });
    else init.body = Readable.toWeb(incoming);
  }
  return new Request$1(url, init);
};
var getRequestCache = Symbol("getRequestCache");
var requestCache = Symbol("requestCache");
var incomingKey = Symbol("incomingKey");
var urlKey = Symbol("urlKey");
var methodKey = Symbol("methodKey");
var headersKey = Symbol("headersKey");
var abortControllerKey = Symbol("abortControllerKey");
var getAbortController = Symbol("getAbortController");
var abortRequest = Symbol("abortRequest");
var bodyBufferKey = Symbol("bodyBuffer");
var bodyReadPromiseKey = Symbol("bodyReadPromise");
var bodyConsumedDirectlyKey = Symbol("bodyConsumedDirectly");
var bodyLockReaderKey = Symbol("bodyLockReader");
var abortReasonKey = Symbol("abortReason");
var newBodyUnusableError = () => {
  return /* @__PURE__ */ new TypeError("Body is unusable");
};
var rejectBodyUnusable = () => {
  return Promise.reject(newBodyUnusableError());
};
var textDecoder = new TextDecoder();
var consumeBodyDirectOnce = (request) => {
  if (request[bodyConsumedDirectlyKey]) return rejectBodyUnusable();
  request[bodyConsumedDirectlyKey] = true;
};
var toArrayBuffer = (buf) => {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
};
var contentType = (request) => {
  return (request[headersKey] ||= newHeadersFromIncoming(request[incomingKey])).get("content-type") || "";
};
var methodTokenRegExp = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
var normalizeIncomingMethod = (method) => {
  if (typeof method !== "string" || method.length === 0) return "GET";
  switch (method) {
    case "DELETE":
    case "GET":
    case "HEAD":
    case "OPTIONS":
    case "PATCH":
    case "POST":
    case "PUT":
    case "QUERY":
      return method;
  }
  const upper = method.toUpperCase();
  switch (upper) {
    case "DELETE":
    case "GET":
    case "HEAD":
    case "OPTIONS":
    case "POST":
    case "PUT":
      return upper;
    default:
      return method;
  }
};
var validateDirectReadMethod = (method) => {
  if (!methodTokenRegExp.test(method)) return /* @__PURE__ */ new TypeError(`'${method}' is not a valid HTTP method.`);
  const normalized = method.toUpperCase();
  if (normalized === "CONNECT" || normalized === "TRACK" || normalized === "TRACE" && method !== "TRACE") return /* @__PURE__ */ new TypeError(`'${method}' HTTP method is unsupported.`);
};
var readBodyWithFastPath = (request, method, fromBuffer) => {
  if (request[bodyConsumedDirectlyKey]) return rejectBodyUnusable();
  const methodName = request.method;
  if (methodName === "GET" || methodName === "HEAD") return request[getRequestCache]()[method]();
  const methodValidationError = validateDirectReadMethod(methodName);
  if (methodValidationError) return Promise.reject(methodValidationError);
  if (request[requestCache]) {
    if (methodName !== "TRACE") return request[requestCache][method]();
  }
  const alreadyUsedError = consumeBodyDirectOnce(request);
  if (alreadyUsedError) return alreadyUsedError;
  const raw = readRawBodyIfAvailable(request);
  if (raw) {
    const result = Promise.resolve(fromBuffer(raw, request));
    request[bodyBufferKey] = void 0;
    return result;
  }
  return readBodyDirect(request).then((buf) => {
    const result = fromBuffer(buf, request);
    request[bodyBufferKey] = void 0;
    return result;
  });
};
var readRawBodyIfAvailable = (request) => {
  const incoming = request[incomingKey];
  if ("rawBody" in incoming && incoming.rawBody instanceof Buffer) return incoming.rawBody;
};
var normalizeAbortError = (request, incoming) => {
  if (incoming.errored) return incoming.errored;
  const reason = request[abortReasonKey];
  if (reason !== void 0) return reason instanceof Error ? reason : new Error(String(reason));
  return /* @__PURE__ */ new Error("Client connection prematurely closed.");
};
var readBodyDirect = (request) => {
  if (request[bodyBufferKey]) return Promise.resolve(request[bodyBufferKey]);
  if (request[bodyReadPromiseKey]) return request[bodyReadPromiseKey];
  const incoming = request[incomingKey];
  if (incoming.readableDidRead) return rejectBodyUnusable();
  const buffered = readBodyBufferedBeforeDisconnect(incoming);
  if (buffered !== void 0) {
    if (buffered instanceof Error) return Promise.reject(buffered);
    request[bodyBufferKey] = buffered;
    return Promise.resolve(buffered);
  }
  const promise = new Promise((resolve, reject) => {
    const chunks = [];
    let settled = false;
    const finish = (callback) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };
    const recoverCompleteBodyAfterDisconnect = (error) => {
      const streamError = incoming.errored ?? error;
      if (!isRecoverableDisconnectedIncoming(incoming) || streamError && streamError.code !== "ECONNRESET") return false;
      finish(() => {
        const recovered = readBodyBufferedBeforeDisconnect(incoming, chunks);
        if (recovered instanceof Error) reject(recovered);
        else if (recovered === void 0) reject(error ?? normalizeAbortError(request, incoming));
        else {
          request[bodyBufferKey] = recovered;
          resolve(recovered);
        }
      });
      return true;
    };
    const onData = (chunk) => {
      chunks.push(toBufferChunk(chunk, incoming.readableEncoding));
    };
    const onEnd = () => {
      finish(() => {
        const buffer = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
        request[bodyBufferKey] = buffer;
        resolve(buffer);
      });
    };
    const onError = (error) => {
      if (recoverCompleteBodyAfterDisconnect(error)) return;
      finish(() => {
        reject(error);
      });
    };
    const onClose = () => {
      if (incoming.readableEnded) {
        onEnd();
        return;
      }
      if (recoverCompleteBodyAfterDisconnect()) return;
      finish(() => {
        reject(normalizeAbortError(request, incoming));
      });
    };
    const cleanup = () => {
      incoming.off("data", onData);
      incoming.off("end", onEnd);
      incoming.off("error", onError);
      incoming.off("close", onClose);
      request[bodyReadPromiseKey] = void 0;
    };
    incoming.on("data", onData);
    incoming.on("end", onEnd);
    incoming.on("error", onError);
    incoming.on("close", onClose);
    queueMicrotask(() => {
      if (settled) return;
      if (incoming.readableEnded) onEnd();
      else if (incoming.errored) onError(incoming.errored);
      else if (incoming.destroyed) onClose();
    });
  });
  request[bodyReadPromiseKey] = promise;
  return promise;
};
var requestPrototype = {
  get method() {
    return this[methodKey];
  },
  get url() {
    return this[urlKey];
  },
  get headers() {
    return this[headersKey] ||= newHeadersFromIncoming(this[incomingKey]);
  },
  [abortRequest](reason) {
    if (this[abortReasonKey] === void 0) this[abortReasonKey] = reason;
    const abortController = this[abortControllerKey];
    if (abortController && !abortController.signal.aborted) abortController.abort(reason);
  },
  [getAbortController]() {
    this[abortControllerKey] ||= new AbortController();
    if (this[abortReasonKey] !== void 0 && !this[abortControllerKey].signal.aborted) this[abortControllerKey].abort(this[abortReasonKey]);
    return this[abortControllerKey];
  },
  [getRequestCache]() {
    const abortController = this[getAbortController]();
    if (this[requestCache]) return this[requestCache];
    const method = this.method;
    if (this[bodyConsumedDirectlyKey] && !(method === "GET" || method === "HEAD")) {
      this[bodyBufferKey] = void 0;
      const init = {
        method: method === "TRACE" ? "GET" : method,
        headers: this.headers,
        signal: abortController.signal
      };
      if (method !== "TRACE") {
        init.body = new ReadableStream({ start(c) {
          c.close();
        } });
        init.duplex = "half";
      }
      const req = new Request$1(this[urlKey], init);
      if (method === "TRACE") Object.defineProperty(req, "method", { get() {
        return "TRACE";
      } });
      return this[requestCache] = req;
    }
    return this[requestCache] = newRequestFromIncoming(this.method, this[urlKey], this.headers, this[incomingKey], abortController);
  },
  get body() {
    if (!this[bodyConsumedDirectlyKey]) return this[getRequestCache]().body;
    const request = this[getRequestCache]();
    if (!this[bodyLockReaderKey] && request.body) this[bodyLockReaderKey] = request.body.getReader();
    return request.body;
  },
  get bodyUsed() {
    if (this[bodyConsumedDirectlyKey]) return true;
    if (this[requestCache]) return this[requestCache].bodyUsed;
    return false;
  }
};
Object.defineProperty(requestPrototype, "signal", { get() {
  return this[getAbortController]().signal;
} });
[
  "cache",
  "credentials",
  "destination",
  "integrity",
  "mode",
  "redirect",
  "referrer",
  "referrerPolicy",
  "keepalive"
].forEach((k) => {
  Object.defineProperty(requestPrototype, k, { get() {
    return this[getRequestCache]()[k];
  } });
});
["clone", "formData"].forEach((k) => {
  Object.defineProperty(requestPrototype, k, { value: function() {
    if (this[bodyConsumedDirectlyKey]) {
      if (k === "clone") throw newBodyUnusableError();
      return rejectBodyUnusable();
    }
    return this[getRequestCache]()[k]();
  } });
});
Object.defineProperty(requestPrototype, "text", { value: function() {
  return readBodyWithFastPath(this, "text", (buf) => textDecoder.decode(buf));
} });
Object.defineProperty(requestPrototype, "arrayBuffer", { value: function() {
  return readBodyWithFastPath(this, "arrayBuffer", (buf) => toArrayBuffer(buf));
} });
Object.defineProperty(requestPrototype, "blob", { value: function() {
  return readBodyWithFastPath(this, "blob", (buf, request) => {
    const type = contentType(request);
    const init = type ? { headers: { "content-type": type } } : void 0;
    return new Response(buf, init).blob();
  });
} });
Object.defineProperty(requestPrototype, "json", { value: function() {
  if (this[bodyConsumedDirectlyKey]) return rejectBodyUnusable();
  return this.text().then(JSON.parse);
} });
Object.defineProperty(requestPrototype, Symbol.for("nodejs.util.inspect.custom"), { value: function(depth, options, inspectFn) {
  return `Request (lightweight) ${inspectFn({
    method: this.method,
    url: this.url,
    headers: this.headers,
    nativeRequest: this[requestCache]
  }, {
    ...options,
    depth: depth == null ? null : depth - 1
  })}`;
} });
Object.setPrototypeOf(requestPrototype, Request$1.prototype);
var newRequest = (incoming, defaultHostname) => {
  const req = Object.create(requestPrototype);
  req[incomingKey] = incoming;
  req[methodKey] = normalizeIncomingMethod(incoming.method);
  const incomingUrl = incoming.url || "";
  if (incomingUrl[0] !== "/" && (incomingUrl.startsWith("http://") || incomingUrl.startsWith("https://"))) {
    if (incoming instanceof Http2ServerRequest) throw new RequestError("Absolute URL for :path is not allowed in HTTP/2");
    try {
      req[urlKey] = new URL(incomingUrl).href;
    } catch (e) {
      throw new RequestError("Invalid absolute URL", { cause: e });
    }
    return req;
  }
  const host = (incoming instanceof Http2ServerRequest ? incoming.authority : incoming.headers.host) || defaultHostname;
  if (!host) throw new RequestError("Missing host header");
  let scheme;
  if (incoming instanceof Http2ServerRequest) {
    scheme = incoming.scheme;
    if (!(scheme === "http" || scheme === "https")) throw new RequestError("Unsupported scheme");
  } else scheme = incoming.socket && incoming.socket.encrypted ? "https" : "http";
  try {
    req[urlKey] = buildUrl(scheme, host, incomingUrl);
  } catch (e) {
    if (e instanceof RequestError) throw e;
    else throw new RequestError("Invalid URL", { cause: e });
  }
  return req;
};
var defaultContentType = "text/plain; charset=UTF-8";
var responseCache = Symbol("responseCache");
var getResponseCache = Symbol("getResponseCache");
var cacheKey = Symbol("cache");
var GlobalResponse = global.Response;
var Response$1 = class Response$12 {
  #body;
  #init;
  [getResponseCache]() {
    const cache = this[cacheKey];
    const liveHeaders = cache && cache[2] instanceof Headers ? cache[2] : void 0;
    delete this[cacheKey];
    return this[responseCache] ||= new GlobalResponse(this.#body, liveHeaders ? {
      status: this.#init?.status,
      statusText: this.#init?.statusText,
      headers: liveHeaders
    } : this.#init);
  }
  constructor(body, init) {
    let headers;
    this.#body = body;
    if (init instanceof GlobalResponse) {
      const cachedGlobalResponse = init[responseCache];
      if (cachedGlobalResponse) {
        this.#init = cachedGlobalResponse;
        this[getResponseCache]();
        return;
      }
      this.#init = init instanceof Response$12 ? init.#init : init;
      headers = new Headers(init.headers);
    } else this.#init = init;
    if (body == null || typeof body === "string" || typeof body?.getReader !== "undefined" || body instanceof Blob || body instanceof Uint8Array) this[cacheKey] = [
      init?.status || 200,
      body ?? null,
      headers || init?.headers
    ];
  }
  get headers() {
    const cache = this[cacheKey];
    if (cache) {
      if (!(cache[2] instanceof Headers)) cache[2] = new Headers(cache[2] || (cache[1] === null ? void 0 : { "content-type": defaultContentType }));
      return cache[2];
    }
    return this[getResponseCache]().headers;
  }
  get status() {
    return this[cacheKey]?.[0] ?? this[getResponseCache]().status;
  }
  get ok() {
    const status = this.status;
    return status >= 200 && status < 300;
  }
};
[
  "body",
  "bodyUsed",
  "redirected",
  "statusText",
  "trailers",
  "type",
  "url"
].forEach((k) => {
  Object.defineProperty(Response$1.prototype, k, { get() {
    return this[getResponseCache]()[k];
  } });
});
[
  "arrayBuffer",
  "blob",
  "clone",
  "formData",
  "json",
  "text"
].forEach((k) => {
  Object.defineProperty(Response$1.prototype, k, { value: function() {
    return this[getResponseCache]()[k]();
  } });
});
Object.defineProperty(Response$1.prototype, Symbol.for("nodejs.util.inspect.custom"), { value: function(depth, options, inspectFn) {
  return `Response (lightweight) ${inspectFn({
    status: this.status,
    headers: this.headers,
    ok: this.ok,
    nativeResponse: this[responseCache]
  }, {
    ...options,
    depth: depth == null ? null : depth - 1
  })}`;
} });
Object.setPrototypeOf(Response$1, GlobalResponse);
Object.setPrototypeOf(Response$1.prototype, GlobalResponse.prototype);
var validRedirectUrl = /^https?:\/\/[!#-;=?-[\]_a-z~A-Z]+$/;
var parseRedirectUrl = (url) => {
  if (url instanceof URL) return url.href;
  if (validRedirectUrl.test(url)) return url;
  return new URL(url).href;
};
var validRedirectStatuses = /* @__PURE__ */ new Set([
  301,
  302,
  303,
  307,
  308
]);
Object.defineProperty(Response$1, "redirect", {
  value: function redirect(url, status = 302) {
    if (!validRedirectStatuses.has(status)) throw new RangeError("Invalid status code");
    return new Response$1(null, {
      status,
      headers: { location: parseRedirectUrl(url) }
    });
  },
  writable: true,
  configurable: true
});
Object.defineProperty(Response$1, "json", {
  value: function json(data, init) {
    const body = JSON.stringify(data);
    if (body === void 0) throw new TypeError("The data is not JSON serializable");
    const initHeaders = init?.headers;
    let headers;
    if (initHeaders) {
      headers = new Headers(initHeaders);
      if (!headers.has("content-type")) headers.set("content-type", "application/json");
    } else headers = { "content-type": "application/json" };
    return new Response$1(body, {
      status: init?.status ?? 200,
      statusText: init?.statusText,
      headers
    });
  },
  writable: true,
  configurable: true
});
async function readWithoutBlocking(readPromise) {
  return Promise.race([readPromise, Promise.resolve().then(() => Promise.resolve(void 0))]);
}
function writeFromReadableStreamDefaultReader(reader, writable, currentReadPromise) {
  const cancel = (error) => {
    reader.cancel(error).catch(() => {
    });
  };
  writable.on("close", cancel);
  writable.on("error", cancel);
  (currentReadPromise ?? reader.read()).then(flow, handleStreamError);
  return reader.closed.finally(() => {
    writable.off("close", cancel);
    writable.off("error", cancel);
  });
  function handleStreamError(error) {
    if (error) writable.destroy(error);
  }
  function onDrain() {
    reader.read().then(flow, handleStreamError);
  }
  function flow({ done, value }) {
    try {
      if (done) writable.end();
      else if (!writable.write(value)) writable.once("drain", onDrain);
      else return reader.read().then(flow, handleStreamError);
    } catch (e) {
      handleStreamError(e);
    }
  }
}
function writeFromReadableStream(stream, writable) {
  if (stream.locked) throw new TypeError("ReadableStream is locked.");
  else if (writable.destroyed) return;
  return writeFromReadableStreamDefaultReader(stream.getReader(), writable);
}
var buildOutgoingHttpHeaders = (headers, defaultContentType2) => {
  const res = {};
  if (!(headers instanceof Headers)) headers = new Headers(headers ?? void 0);
  if (headers.has("set-cookie")) {
    const cookies = [];
    for (const [k, v] of headers) if (k === "set-cookie") cookies.push(v);
    else res[k] = v;
    if (cookies.length > 0) res["set-cookie"] = cookies;
  } else for (const [k, v] of headers) res[k] = v;
  if (defaultContentType2) res["content-type"] ??= defaultContentType2;
  return res;
};
var outgoingEnded = Symbol("outgoingEnded");
var incomingDraining = Symbol("incomingDraining");
var DRAIN_TIMEOUT_MS = 500;
var MAX_DRAIN_BYTES = 64 * 1024 * 1024;
var drainIncoming = (incoming) => {
  const incomingWithDrainState = incoming;
  if (incoming.destroyed || incomingWithDrainState[incomingDraining]) return;
  incomingWithDrainState[incomingDraining] = true;
  if (incoming instanceof Http2ServerRequest) {
    try {
      incoming.stream?.close?.(constants.NGHTTP2_NO_ERROR);
    } catch {
    }
    return;
  }
  let bytesRead = 0;
  const cleanup = () => {
    clearTimeout(timer);
    incoming.off("data", onData);
    incoming.off("end", cleanup);
    incoming.off("error", cleanup);
  };
  const forceClose = () => {
    cleanup();
    const socket = incoming.socket;
    if (socket && !socket.destroyed) {
      if (typeof socket.destroySoon === "function") socket.destroySoon();
      else if (typeof socket.destroy === "function") socket.destroy();
    }
  };
  const timer = setTimeout(forceClose, DRAIN_TIMEOUT_MS);
  timer.unref?.();
  const onData = (chunk) => {
    bytesRead += chunk.length;
    if (bytesRead > MAX_DRAIN_BYTES) forceClose();
  };
  incoming.on("data", onData);
  incoming.on("end", cleanup);
  incoming.on("error", cleanup);
  incoming.resume();
};
var makeCloseHandler = (req, incoming, outgoing, needsBodyCleanup) => () => {
  if (incoming.errored) {
    recordBodyBufferedBeforeDisconnect(incoming);
    req[abortRequest](incoming.errored.toString());
  } else if (!outgoing.writableFinished) {
    recordBodyBufferedBeforeDisconnect(incoming);
    req[abortRequest]("Client connection prematurely closed.");
  }
  if (needsBodyCleanup && !incoming.readableEnded) setTimeout(() => {
    if (!incoming.readableEnded) setTimeout(() => {
      drainIncoming(incoming);
    });
  });
};
var isImmediateCacheableResponse = (res) => {
  if (!(cacheKey in res)) return false;
  const body = res[cacheKey][1];
  return body === null || typeof body === "string" || body instanceof Uint8Array;
};
var handleRequestError = () => new Response(null, { status: 400 });
var handleFetchError = (e) => new Response(null, { status: e instanceof Error && (e.name === "TimeoutError" || e.constructor.name === "TimeoutError") ? 504 : 500 });
var handleResponseError = (e, outgoing) => {
  const err = e instanceof Error ? e : new Error("unknown error", { cause: e });
  if (err.code === "ERR_STREAM_PREMATURE_CLOSE") console.info("The user aborted a request.");
  else {
    console.error(e);
    if (!outgoing.headersSent) outgoing.writeHead(500, { "Content-Type": "text/plain" });
    outgoing.end(`Error: ${err.message}`);
    outgoing.destroy(err);
  }
};
var flushHeaders = (outgoing) => {
  if ("flushHeaders" in outgoing && outgoing.writable) outgoing.flushHeaders();
};
var responseViaCache = async (res, outgoing) => {
  let [status, body, header] = res[cacheKey];
  if (!header) {
    if (body === null) {
      outgoing.writeHead(status);
      outgoing.end();
    } else if (typeof body === "string") {
      outgoing.writeHead(status, {
        "Content-Type": defaultContentType,
        "Content-Length": Buffer.byteLength(body)
      });
      outgoing.end(body);
    } else if (body instanceof Uint8Array) {
      outgoing.writeHead(status, {
        "Content-Type": defaultContentType,
        "Content-Length": body.byteLength
      });
      outgoing.end(body);
    } else if (body instanceof Blob) {
      outgoing.writeHead(status, {
        "Content-Type": defaultContentType,
        "Content-Length": body.size
      });
      outgoing.end(new Uint8Array(await body.arrayBuffer()));
    } else {
      outgoing.writeHead(status, { "Content-Type": defaultContentType });
      flushHeaders(outgoing);
      await writeFromReadableStream(body, outgoing)?.catch((e) => handleResponseError(e, outgoing));
    }
    outgoing[outgoingEnded]?.();
    return;
  }
  let hasContentLength = false;
  if (header instanceof Headers) {
    hasContentLength = header.has("content-length");
    header = buildOutgoingHttpHeaders(header, body === null ? void 0 : defaultContentType);
  } else if (Array.isArray(header)) {
    const headerObj = new Headers(header);
    hasContentLength = headerObj.has("content-length");
    header = buildOutgoingHttpHeaders(headerObj, body === null ? void 0 : defaultContentType);
  } else for (const key in header) if (key.length === 14 && key.toLowerCase() === "content-length") {
    hasContentLength = true;
    break;
  }
  if (!hasContentLength) {
    if (typeof body === "string") header["Content-Length"] = Buffer.byteLength(body);
    else if (body instanceof Uint8Array) header["Content-Length"] = body.byteLength;
    else if (body instanceof Blob) header["Content-Length"] = body.size;
  }
  outgoing.writeHead(status, header);
  if (body == null) outgoing.end();
  else if (typeof body === "string" || body instanceof Uint8Array) outgoing.end(body);
  else if (body instanceof Blob) outgoing.end(new Uint8Array(await body.arrayBuffer()));
  else {
    flushHeaders(outgoing);
    await writeFromReadableStream(body, outgoing)?.catch((e) => handleResponseError(e, outgoing));
  }
  outgoing[outgoingEnded]?.();
};
var isPromise = (res) => typeof res.then === "function";
var responseViaResponseObject = async (res, outgoing, options = {}) => {
  if (isPromise(res)) if (options.errorHandler) try {
    res = await res;
  } catch (err) {
    const errRes = await options.errorHandler(err);
    if (!errRes) return;
    res = errRes;
  }
  else res = await res.catch(handleFetchError);
  if (cacheKey in res) return responseViaCache(res, outgoing);
  const resHeaderRecord = buildOutgoingHttpHeaders(res.headers, res.body === null ? void 0 : defaultContentType);
  if (res.body) {
    const reader = res.body.getReader();
    const values = [];
    let done = false;
    let currentReadPromise = void 0;
    if (resHeaderRecord["transfer-encoding"] !== "chunked") {
      let maxReadCount = 2;
      for (let i = 0; i < maxReadCount; i++) {
        currentReadPromise ||= reader.read();
        const chunk = await readWithoutBlocking(currentReadPromise).catch((e) => {
          console.error(e);
          done = true;
        });
        if (!chunk) {
          if (i === 1) {
            await new Promise((resolve) => setTimeout(resolve));
            maxReadCount = 3;
            continue;
          }
          break;
        }
        currentReadPromise = void 0;
        if (chunk.value) values.push(chunk.value);
        if (chunk.done) {
          done = true;
          break;
        }
      }
      if (done && !("content-length" in resHeaderRecord)) resHeaderRecord["content-length"] = values.reduce((acc, value) => acc + value.length, 0);
    }
    outgoing.writeHead(res.status, resHeaderRecord);
    values.forEach((value) => {
      outgoing.write(value);
    });
    if (done) outgoing.end();
    else {
      if (values.length === 0) flushHeaders(outgoing);
      await writeFromReadableStreamDefaultReader(reader, outgoing, currentReadPromise);
    }
  } else if (resHeaderRecord[X_ALREADY_SENT]) {
  } else {
    outgoing.writeHead(res.status, resHeaderRecord);
    outgoing.end();
  }
  outgoing[outgoingEnded]?.();
};
var getRequestListener = (fetchCallback, options = {}) => {
  const autoCleanupIncoming = options.autoCleanupIncoming ?? true;
  if (options.overrideGlobalObjects !== false && global.Request !== Request$1) {
    Object.defineProperty(global, "Request", { value: Request$1 });
    Object.defineProperty(global, "Response", { value: Response$1 });
  }
  return async (incoming, outgoing) => {
    let res, req;
    let needsBodyCleanup = false;
    let closeHandlerAttached = false;
    const ensureCloseHandler = () => {
      if (!req || closeHandlerAttached) return;
      closeHandlerAttached = true;
      outgoing.on("close", makeCloseHandler(req, incoming, outgoing, needsBodyCleanup));
    };
    try {
      req = newRequest(incoming, options.hostname);
      needsBodyCleanup = autoCleanupIncoming && !(incoming.method === "GET" || incoming.method === "HEAD");
      if (needsBodyCleanup) {
        incoming[wrapBodyStream] = true;
        if (incoming instanceof Http2ServerRequest) outgoing[outgoingEnded] = () => {
          if (!incoming.readableEnded) setTimeout(() => {
            if (!incoming.readableEnded) setTimeout(() => {
              incoming.destroy();
              outgoing.destroy();
            });
          });
        };
      }
      res = fetchCallback(req, {
        incoming,
        outgoing
      });
      if (!isPromise(res) && isImmediateCacheableResponse(res)) {
        if (needsBodyCleanup && !incoming.readableEnded) outgoing.once("finish", () => {
          if (!incoming.readableEnded) drainIncoming(incoming);
        });
        return responseViaCache(res, outgoing);
      }
      ensureCloseHandler();
    } catch (e) {
      if (!res) if (options.errorHandler) {
        ensureCloseHandler();
        res = await options.errorHandler(req ? e : toRequestError(e));
        if (!res) return;
      } else if (!req) res = handleRequestError();
      else res = handleFetchError(e);
      else return handleResponseError(e, outgoing);
    }
    try {
      return await responseViaResponseObject(res, outgoing, options);
    } catch (e) {
      return handleResponseError(e, outgoing);
    }
  };
};
var CloseEvent = globalThis.CloseEvent ?? class extends Event {
  #eventInitDict;
  constructor(type, eventInitDict = {}) {
    super(type, eventInitDict);
    this.#eventInitDict = eventInitDict;
  }
  get wasClean() {
    return this.#eventInitDict.wasClean ?? false;
  }
  get code() {
    return this.#eventInitDict.code ?? 0;
  }
  get reason() {
    return this.#eventInitDict.reason ?? "";
  }
};
var ErrorEvent = globalThis.ErrorEvent ?? class extends Event {
  #eventInitDict;
  constructor(type, eventInitDict = {}) {
    super(type, eventInitDict);
    this.#eventInitDict = eventInitDict;
  }
  get message() {
    return this.#eventInitDict.message ?? "";
  }
  get filename() {
    return this.#eventInitDict.filename ?? "";
  }
  get lineno() {
    return this.#eventInitDict.lineno ?? 0;
  }
  get colno() {
    return this.#eventInitDict.colno ?? 0;
  }
  get error() {
    return this.#eventInitDict.error ?? null;
  }
};
var generateConnectionSymbol = () => Symbol("connection");
var CONNECTION_SYMBOL_KEY = Symbol("CONNECTION_SYMBOL_KEY");
var WAIT_FOR_WEBSOCKET_SYMBOL = Symbol("WAIT_FOR_WEBSOCKET_SYMBOL");
var upgradeWebSocket = defineWebSocketHelper(async (c, events, options) => {
  if (c.req.header("upgrade")?.toLowerCase() !== "websocket") return;
  const env = c.env;
  const waitForWebSocket = env[WAIT_FOR_WEBSOCKET_SYMBOL];
  if (!waitForWebSocket || !env.incoming) return new Response(null, { status: 500 });
  const connectionSymbol = generateConnectionSymbol();
  env[CONNECTION_SYMBOL_KEY] = connectionSymbol;
  (async () => {
    let ws;
    try {
      ws = await waitForWebSocket(env.incoming, connectionSymbol);
    } catch {
      return;
    }
    const messagesReceivedInStarting = [];
    const bufferMessage = (data, isBinary) => {
      messagesReceivedInStarting.push([data, isBinary]);
    };
    ws.on("message", bufferMessage);
    const ctx = {
      binaryType: "arraybuffer",
      close(code, reason) {
        ws.close(code, reason);
      },
      protocol: ws.protocol,
      raw: ws,
      get readyState() {
        return ws.readyState;
      },
      send(source, opts) {
        ws.send(source, { compress: opts?.compress });
      },
      url: new URL(c.req.url)
    };
    try {
      events?.onOpen?.(new Event("open"), ctx);
    } catch (e) {
      (options?.onError ?? console.error)(e);
    }
    const handleMessage = (data, isBinary) => {
      const datas = Array.isArray(data) ? data : [data];
      for (const data2 of datas) try {
        events?.onMessage?.(new MessageEvent("message", { data: isBinary ? data2 instanceof ArrayBuffer ? data2 : data2.buffer.slice(data2.byteOffset, data2.byteOffset + data2.byteLength) : typeof data2 === "string" ? data2 : Buffer.from(data2).toString("utf-8") }), ctx);
      } catch (e) {
        (options?.onError ?? console.error)(e);
      }
    };
    ws.off("message", bufferMessage);
    for (const message of messagesReceivedInStarting) handleMessage(...message);
    ws.on("message", (data, isBinary) => {
      handleMessage(data, isBinary);
    });
    ws.on("close", (code, reason) => {
      try {
        events?.onClose?.(new CloseEvent("close", {
          code,
          reason: reason.toString()
        }), ctx);
      } catch (e) {
        (options?.onError ?? console.error)(e);
      }
    });
    ws.on("error", (error) => {
      try {
        events?.onError?.(new ErrorEvent("error", { error }), ctx);
      } catch (e) {
        (options?.onError ?? console.error)(e);
      }
    });
  })();
  return new Response();
});

// src/app.ts
import { createHash } from "node:crypto";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

// ../../packages/core-docs/src/montar-avaliacao.ts
var TRACO = "\u2014";
var SUBTITULO_ABNT = "Conforme a ABNT NBR 14.653\n(Avalia\xE7\xE3o de Bens Im\xF3veis)";
var MESES = [
  "janeiro",
  "fevereiro",
  "mar\xE7o",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro"
];
function texto(v) {
  return typeof v === "string" ? v.trim() : "";
}
function moedaNum(n) {
  if (n === null || n === void 0 || Number.isNaN(n)) return TRACO;
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function dataPorExtenso(s) {
  const t = s.trim();
  if (!t) return "";
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  const br = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(t);
  let dia = 0;
  let mes = 0;
  let ano = 0;
  if (iso) {
    ano = Number(iso[1]);
    mes = Number(iso[2]);
    dia = Number(iso[3]);
  } else if (br) {
    dia = Number(br[1]);
    mes = Number(br[2]);
    ano = Number(br[3]);
  } else {
    return t;
  }
  const nomeMes = MESES[mes - 1];
  if (!nomeMes || dia < 1 || dia > 31) return t;
  return `${dia} de ${nomeMes} de ${ano}`;
}
function valorExib(jsonb, coluna) {
  if (jsonb.trim() !== "") return `R$ ${jsonb.trim()}`;
  return moedaNum(coluna);
}
function pares(itens) {
  return {
    tipo: "pares",
    itens: itens.filter(([, v]) => v && v !== TRACO).map(([chave, valor]) => ({ chave, valor }))
  };
}
function paragrafo(texto2) {
  const t = texto2.trim();
  return t ? { tipo: "paragrafo", texto: t } : null;
}
function secao(numero, titulo, blocos) {
  return { numero, titulo, blocos: blocos.filter((b) => b !== null) };
}
function caixaImovel(areaTerreno, areaConstruida, descricao) {
  const partes = [
    areaTerreno.trim() ? `\xC1rea total: ${areaTerreno.trim()} m\xB2` : "",
    areaConstruida.trim() ? `\xC1rea constru\xEDda: ${areaConstruida.trim()} m\xB2` : ""
  ].filter(Boolean);
  const texto2 = descricao.trim();
  if (partes.length === 0 && !texto2) return null;
  return { tipo: "caixaImovel", titulo: partes.join("   |   "), texto: texto2 };
}
function montarDocumentoAvaliacao(dados) {
  const s = (codigo) => dados.secoes[codigo] ?? {};
  const val = (codigo, chave) => texto(s(codigo)[chave]);
  const loc = s("localizacao");
  const enderecoLinha = [
    texto(loc.logradouro),
    texto(loc.numero),
    texto(loc.bairro),
    [texto(loc.cidade), texto(loc.uf)].filter(Boolean).join("/"),
    texto(loc.cep)
  ].filter(Boolean).join(", ");
  const valorizacao = Array.isArray(s("fatores").valorizacao) ? s("fatores").valorizacao : [];
  const depreciacao = Array.isArray(s("fatores").depreciacao) ? s("fatores").depreciacao : [];
  const grau = dados.grau_fundamentacao;
  const grauRotulo = grau === 1 ? "Fraco" : grau === 2 ? "M\xE9dio" : grau === 3 ? "Forte" : TRACO;
  const secoes = [
    // 1. Solicitante
    secao("1", "Solicitante", [
      pares([
        ["Nome", val("solicitante", "nome")],
        ["CPF", val("solicitante", "cpf")],
        ["RG", val("solicitante", "rg")],
        ["Estado civil", val("solicitante", "estado_civil")],
        ["Nacionalidade", val("solicitante", "nacionalidade")],
        ["Profiss\xE3o", val("solicitante", "profissao")]
      ])
    ]),
    // 2. Avaliador
    secao("2", "Avaliador", [
      pares([
        ["Nome", val("avaliador", "nome")],
        ["E-mail", val("avaliador", "email")],
        ["Telefone", val("avaliador", "telefone")],
        ["CRECI", val("avaliador", "creci")],
        ["CAU/CREA", val("avaliador", "cau_crea")]
      ])
    ]),
    // 3. Finalidade
    secao("3", "Finalidade", [paragrafo(dados.finalidade ?? val("finalidade", "finalidade"))]),
    // 4. Objeto
    secao("4", "Objeto", [
      pares([
        ["Matr\xEDcula", val("objeto", "matricula")],
        ["Cart\xF3rio", val("objeto", "cartorio")],
        ["Inscri\xE7\xE3o de IPTU", val("objeto", "iptu_inscricao")]
      ])
    ]),
    // 5. Vistoria
    secao("5", "Vistoria", [
      pares([
        ["Data da vistoria", dataPorExtenso(dados.data_vistoria ?? val("vistoria", "data_vistoria"))],
        ["Situa\xE7\xE3o de ocupa\xE7\xE3o", val("vistoria", "situacao_ocupacao")]
      ]),
      paragrafo(val("vistoria", "observacoes"))
    ]),
    // 6. Localizacao e Infraestrutura
    secao("6", "Localiza\xE7\xE3o e Infraestrutura", [paragrafo(enderecoLinha)]),
    // 7. Do Imovel: pares dos atributos + box de areas com descricao.
    secao("7", "Do Im\xF3vel", [
      pares([
        ["Tipo", val("do_imovel", "tipo")],
        ["Quartos", val("do_imovel", "quartos")],
        ["Banheiros", val("do_imovel", "banheiros")],
        ["Vagas", val("do_imovel", "vagas")],
        ["Ano de constru\xE7\xE3o", val("do_imovel", "ano_construcao")]
      ]),
      caixaImovel(
        val("do_imovel", "area_terreno"),
        val("do_imovel", "area_construida"),
        val("do_imovel", "descricao")
      )
    ]),
    // 8. Situacao Documental
    secao("8", "Situa\xE7\xE3o Documental", [paragrafo(val("situacao_documental", "descricao"))]),
    // 9. Fatores Influenciantes: dois boxes (verde valorizantes, vermelho depreciantes).
    secao("9", "Fatores Influenciantes", [
      valorizacao.length > 0 || depreciacao.length > 0 ? {
        tipo: "fatores",
        valorizantes: valorizacao.map(texto).filter(Boolean),
        depreciantes: depreciacao.map(texto).filter(Boolean)
      } : null
    ]),
    // 10. Metodologia
    secao("10", "Metodologia", [paragrafo(dados.metodologia ?? val("metodologia", "descricao"))]),
    // 10.1 Quadro Resumo de Valores: tabela com linha final "Valor medio considerado".
    secao("10.1", "Quadro Resumo de Valores", [
      {
        tipo: "tabela",
        cabecalho: ["M\xE9todos utilizados", "R$ Venda", "R$ Aluguel"],
        alinhamento: ["esquerda", "direita", "direita"],
        linhas: [
          [
            "M\xE9todo Comparativo Direto",
            valorExib(val("valores", "valor_comparativo"), null),
            valorExib(val("valores", "aluguel_comparativo"), null)
          ],
          [
            "M\xE9todo Evolutivo",
            valorExib(val("valores", "valor_evolutivo"), null),
            valorExib(val("valores", "aluguel_evolutivo"), null)
          ],
          [
            "M\xE9todo Capitaliza\xE7\xE3o da Renda",
            valorExib(val("valores", "valor_capitalizacao"), null),
            valorExib(val("valores", "aluguel_capitalizacao"), null)
          ]
        ],
        total: [
          "Valor m\xE9dio considerado",
          valorExib(val("valores", "valor_medio"), null),
          valorExib(val("valores", "aluguel_medio"), dados.valor_locacao_sugerido)
        ]
      }
    ]),
    // 11. Conclusao de Valor: box de destaque + data de referencia (ABNT).
    secao("11", "Conclus\xE3o de Valor", [
      {
        tipo: "destaqueValor",
        rotulo: "Valor de mercado estimado",
        valor: valorExib(val("conclusao", "valor_final"), dados.valor_total),
        extenso: val("conclusao", "valor_total_extenso"),
        nota: val("conclusao", "percentual_variacao") ? `Admitindo-se varia\xE7\xE3o de \xB1${val("conclusao", "percentual_variacao")}%` : ""
      },
      dados.data_referencia ? pares([["Data de refer\xEAncia", dataPorExtenso(dados.data_referencia)]]) : null
    ]),
    // 12. Valor de Liquidacao Imediata: box compacto.
    secao("12", "Valor de Liquida\xE7\xE3o Imediata", [
      {
        tipo: "liquidacao",
        texto: val("liquidacao", "percentual_liquidacao") ? `Considerando ${val("liquidacao", "percentual_liquidacao")}% do valor de mercado para venda for\xE7ada ou acelerada, o valor estimado para liquida\xE7\xE3o imediata \xE9 de:` : "Valor estimado para liquida\xE7\xE3o imediata, em venda for\xE7ada ou acelerada:",
        valor: valorExib(val("liquidacao", "valor_liquidacao"), dados.valor_liquidacao_forcada),
        extenso: val("liquidacao", "valor_liquidacao_extenso")
      }
    ]),
    // 13. Fundamentacao Tecnica: badge de grau com cor dinamica + justificativa.
    secao("13", "Fundamenta\xE7\xE3o T\xE9cnica", [
      { tipo: "badgeGrau", rotulo: grauRotulo, nivel: grau ?? null, texto: val("justificativa", "detalhada") }
    ]),
    // 14. Consideracoes Finais
    secao("14", "Considera\xE7\xF5es Finais", [paragrafo(val("consideracoes_finais", "descricao"))])
  ];
  const localFecho = val("consideracoes_finais", "cidade_parecer") || [texto(loc.cidade), texto(loc.uf)].filter(Boolean).join(", ");
  const dataFecho = dataPorExtenso(
    val("consideracoes_finais", "data_parecer") || dados.data_conclusao || dados.data_referencia || ""
  );
  const registro = [
    val("avaliador", "creci") && `CRECI n\xBA ${val("avaliador", "creci")}`,
    val("avaliador", "cau_crea") && `CAU/CREA n\xBA ${val("avaliador", "cau_crea")}`
  ].filter(Boolean).join("   \xB7   ");
  return {
    titulo: "Avalia\xE7\xE3o T\xE9cnica de Im\xF3veis",
    numero: dados.numero,
    marca: dados.marca,
    capa: { subtitulo: SUBTITULO_ABNT, local: localFecho, data: dataFecho },
    secoes,
    fecho: {
      local: localFecho,
      data: dataFecho,
      avaliador: val("avaliador", "nome"),
      registro
    },
    anexoFotos: dados.fotos
  };
}

// ../../packages/core-docs/src/render-pdf.ts
import PDFDocument from "pdfkit";

// ../../packages/core-docs/src/assets/fontes-embutidas.ts
var DEJAVU_SANS = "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crxy2HLocvVzBnMXcyRzNHNOc3pzlXOic71z6XQDdEh0WnS/dQx1dHXHdhR2anaEdtN3A3chdzd3f3eMd5l3pnezd8B3zQAAAAEAAAACXrgFHObeXw889QAfCAAAAAAA08Ir/AAAAADTwiv899b8TA5ZCdwAAAAIAAAAAAAAAAAEzQBmAosAAAM1ATUDrgDFBrQAngUXAKoHmgBxBj0AgQIzAMUDHwCwAx8ApAQAAD0GtADZAosAngLjAGQCiwDbArIAAAUXAIcFFwDhBRcAlgUXAJwFFwBkBRcAngUXAI8FFwCoBRcAiwUXAIECsgDwArIAnga0ANkGtADZBrQA2QQ/AJMIAACHBXkAEAV9AMkFlgBzBikAyQUOAMkEmgDJBjMAcwYEAMkCXADJAlz/lgU/AMkEdQDJBucAyQX8AMkGTABzBNMAyQZMAHMFjwDJBRQAhwTj//oF2wCyBXkAEAfpAEQFewA9BOP//AV7AFwDHwCwArIAAAMfAMcGtADZBAD/7AQAAKoE5wB7BRQAugRmAHEFFABxBOwAcQLRAC8FFABxBRIAugI5AMECOf/bBKIAugI5AMEHywC6BRIAugTlAHEFFAC6BRQAcQNKALoEKwBvAyMANwUSAK4EvAA9BosAVgS8ADsEvAA9BDMAWAUXAQACsgEEBRcBAAa0ANkCiwAAAzUBNQUXAKwFFwCBBRcAXgUXAFICsgEEBAAAXAQAANcIAAEbA8UAcwTlAJ4GtADZAuMAZAgAARsEAADVBAAAwwa0ANkDNQBeAzUAYgQAAXMFFwCuBRcAngKLANsEAAEjAzUAiQPFAGAE5QDBB8EAiQfBAIkHwQBiBD8AjwV5ABAFeQAQBXkAEAV5ABAFeQAQBXkAEAfLAAgFlgBzBQ4AyQUOAMkFDgDJBQ4AyQJcADsCXACiAlz//gJcAAYGMwAKBfwAyQZMAHMGTABzBkwAcwZMAHMGTABzBrQBGQZMAGYF2wCyBdsAsgXbALIF2wCyBOP//ATXAMkFCgC6BOcAewTnAHsE5wB7BOcAewTnAHsE5wB7B9sAewRmAHEE7ABxBOwAcQTsAHEE7ABxAjn/xwI5AJACOf/eAjn/9ATlAHEFEgC6BOUAcQTlAHEE5QBxBOUAcQTlAHEGtADZBOUASAUSAK4FEgCuBRIArgUSAK4EvAA9BRQAugS8AD0FeQAQBOcAewV5ABAE5wB7BXkAEATnAHsFlgBzBGYAcQWWAHMEZgBxBZYAcwRmAHEFlgBzBGYAcQYpAMkFFABxBjMACgUUAHEFDgDJBOwAcQUOAMkE7ABxBQ4AyQTsAHEFDgDJBOwAcQUOAMkE7ABxBjMAcwUUAHEGMwBzBRQAcQYzAHMFFABxBjMAcwUUAHEGBADJBRL/5QdUAMkFjwB4Alz/5AI5/9MCXAADAjn/8gJc//UCOf/kAlwAsAI5AJYCXADJAjkAwQS4AMkEcgDBAlz/lgI5/9sFPwDJBKIAugSiALoEdQDJAjkAwQR1AMkCOQCIBHUAyQMAAMEEdQDJArwAwQR///ICRgACBfwAyQUSALoF/ADJBRIAugX8AMkFEgC6BoIAzQX8AMkFEgC6BkwAcwTlAHEGTABzBOUAcQZMAHME5QBxCI8AcwgvAHEFjwDJA0oAugWPAMkDSgCCBY8AyQNKALoFFACHBCsAbwUUAIcEKwBvBRQAhwQrAG8FFACHBCsAbwTj//oDIwA3BOP/+gMjADcE4//6AyMANwXbALIFEgCuBdsAsgUSAK4F2wCyBRIArgXbALIFEgCuBdsAsgUSAK4F2wCyBRIArgfpAEQGiwBWBOP//AS8AD0E4//8BXsAXAQzAFgFewBcBDMAWAV7AFwEMwBYAtEALwUUACAF4f+XBX0AyQUUALoFfQAABRQAAAWgAHMFlgBzBGYAcQYzAAoGjf+XBX0AyQUUAHEE5QBxBQ4AgwZMAHUE6gCkBJr/lgLR/38GMwBzBX4ACAffALoC1ADJAlwACgX3AMkEogC5AjkACgS8AD0HywCyBfz/lgUSALoGTABzB04AZwTlAHYHlwBzBhMAcQU3/5cFFAC5BY8AyQUUAHIEKwBkBQ4AyQKw/vIDIwA3BOMAGAMjADcE4//6Bt0ArQUSALAGHQBOBcQAyQXz//wF2AA9BXsAXAQzAFgFVACgBVQAXASfAGgEMwBxBRcAlgVUAF0EnwBoBBUAWAUUALoCXADJA/AAyQOsABQCXQDJC2AAyQpkAMkJPABxBq8AyQZLAMkDpwDBB3MAyQdkAMkGYQC6BXkAEATnAHsCXP/+Ajn/4AZMAHME5QBxBdsAsgUSAK4F2wCyBRIArgXbALIFEgCuBdsAsgUSAK4F2wCyBRIArgTsAHEFeQAQBOcAewV5ABAE5wB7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KysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrACsrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysdATUAuADLAMsAwQCqAJwBpgC4AGYAAABxAMsAoAKyAIUAdQC4AMMBywGJAi0AywCmAPAA0wCqAIcAywOqBAABSgAzAMsAAADZBQIA9AFUALQAnAE5ARQBOQcGBAAETgS0BFIEuATnBM0ANwRzBM0EYARzATMDogVWBaYFVgU5A8UCEgDJAB8AuAHfAHMAugPpAzMDvAREBA4A3wPNA6oA5QOqBAQAAADLAI8ApAB7ALgAFAFvAH8CewJSAI8AxwXNAJoAmgBvAMsAzQGeAdMA8AC6AYMA1QCYAwQCSACeAdUAwQDLAPYAgwNUAn8AAAMzAmYA0wDHAKQAzQCPAJoAcwQABdUBCgD+AisApAC0AJwAAABiAJwAAAAdAy0F1QXVBdUF8AB/AHsAVACkBrgGFAcjAdMAuADLAKYBwwHsBpMAoADTA1wDcQPbAYUEIwSoBEgAjwE5ARQBOQNgAI8F1QGaBhQHIwZmAXkEYARgBGAEewCcAAACdwRgAaoA6QRgB2IAewDFAH8CewAAALQCUgXNAGYAvABmAHcGEADNATsBhQOJAI8AewAAAB0AzQdKBC8AnACcAAAHfQBvAAAAbwM1AGoAbwB7AK4AsgAtA5YAjwJ7APYAgwNUBjcF9gCPAJwE4QJmAI8BjQL2AM0DRAApAGYE7gBzAAAUAACWAAAAAAAHAFoAAwABBAkAAAEwAAAAAwABBAkAAQAWATAAAwABBAkAAgAIAUYAAwABBAkAAwAWATAAAwABBAkABAAWATAAAwABBAkABQAYAU4AAwABBAkABgAUAWYAQwBvAHAAeQByAGkAZwBoAHQAIAAoAGMAKQAgADIAMAAwADMAIABiAHkAIABCAGkAdABzAHQAcgBlAGEAbQAsACAASQBuAGMALgAgAEEAbABsACAAUgBpAGcAaAB0AHMAIABSAGUAcwBlAHIAdgBlAGQALgAKAEMAbwBwAHkAcgBpAGcAaAB0ACAAKABjACkAIAAyADAAMAA2ACAAYgB5ACAAVABhAHYAbQBqAG8AbgBnACAAQgBhAGgALgAgAEEAbABsACAAUgBpAGcAaAB0AHMAIABSAGUAcwBlAHIAdgBlAGQALgAKAEQAZQBqAGEAVgB1ACAAYwBoAGEAbgBnAGUAcwAgAGEAcgBlACAAaQBuACAAcAB1AGIAbABpAGMAIABkAG8AbQBhAGkAbgAKAEQAZQBqAGEAVgB1ACAAUwBhAG4AcwBCAG8AbwBrAFYAZQByAHMAaQBvAG4AIAAyAC4AMwA3AEQAZQBqAGEAVgB1AFMAYQBuAHMAAwAAAAAAAP9+AFoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIACAAC//8AAwABAAAADAAAAAAAAAACAAgAAQIPAAECJQJgAAECYQJhAAICYgJrAAECbAJuAAICbwKPAAECkQKmAAECswKzAAEAAQAAAAoALgA8AAJERkxUAA5sYXRuABgABAAAAAD//wAAAAQAAAAA//8AAQAAAAFrZXJuAAgAAAABAAAAAQAEAAIAAAABAAgAAh/AAAQAACCAIlgANABOAAAAAAAAAAD/0/+3AAAAAAAAAEsAcgA5AEsAAP9EAAD/iP+t/5r/DQAAAAAAAAAAAAAAAAAAAAAAAAAAACYAAAAAAAAAAP/JAAAAAP/cAAAAAAAAAAAAAAAAAAAAJgAA/9MAAAAAAAAAAAAAAAAAAAAAAEsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/0//c/9wAOQAA/9wAAAAA/9wAAP/c/9wAAP9hAAD/ff+QAAD/YQAAAAD/3P/c/9z/twAAAAAAAAAA/9wAAAAA/9wAAP+I/60AAP91/7cAAAAA/9wAAP/cAAD/3AAAADkAAP/c/9z/3P/c/9z/3P/c/9wAAAAA/9z/3P9hAAAAAP+Q/63/Yf91/9z/3P9hAAD/Yf91/vj/AwAvAAAAAAAAAAAAAAAA/9wAAAAA/9wAAP/cAAD/3AAAAAD/wf+3AAD/kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/8H/3AAA/9wAAAAAAAAAAAAAAAAAAAAA/9wAAAAAAAAAAAAA/9z/3AAAAAD/3AAAAAAAAP+3AAD/kAAA/9wAAAAAAAAAAAAA/5D/kP+tAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3AAAAAAAAAAAAAD/3AAAAAAAJgAAAAAAAAAAAAD/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3AAAAAD/kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3AAAAAAAAAAAAAAAAAAA/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/kAAAAAAAAAAAAAD/kAAA/9P/yf9EAAAAAP63/2H/RAAAAAAAAAAAAAAAAAAAAAD/3P/cAAAAAAAAAAAAAAAA/0QAAAAA/5AAAAAA/2sAAAAA/7f/awAAAAD/kAAAAAAAAP9EAAAAAAAAAAD/RP+QAAD/t/+Q/0T/RAAAAAAAAAAAAAAAAP+QAAAAAP9r/7cAAP/c/9z/kAAAAAAAAP9EAAD/t//c/7cAAP9E/9MAAP6IAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP+3AAAAAAAAAAD/mgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9P/0//JAAAAAP/cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/7f/wf+3AAD/twAAAAD/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/7f/wf+QAAD/KQAAAAD/3AAA/5AAAAAAAAAAAP+QAAAAAP9h/8kAAP+3AAD/twAA/9wAAAAA/5oAAAAAAAAAAAAA/5oAAAAAAAD/mgAAAAAAAP9r/30AAAAA/5D/3P+aAAD/mv+aAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/8H/wQAAAAD/3AAAAAAALwAAAAAAAAAAAAAAAP+3AAAAAP7m/5r/H/9EAAD+8AAAAAAAAAAA/9wAAAAAAAAAAAAA/9wAAAAAAAD/3AAAAAAAAP9EAAAAAAAAAAAAAP/cAAD/3P/cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/mH95gAAAAAAOf+t/9z/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3AAA/33/kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9P/3P9EAAD/0/7BAAD/fQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/0wAA/6QAAAAA/7cAAAAA/9MAAP/c/7f/3P/cAAD/3AAAAAAAAAAA/9wAAAAAAAD/pP+3AAD/t//cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACYAJv63AAAAOQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9P/3P99AAD/rf+3/8H/rQAA/5oAAAAAAAAAAAAAAAAAAP9rAAD/kP+tAAD/fQAA/9MAAAAA/6QAAAAAAAAAAAAA/6QAAAAAAAD/pAAAAAAAAP+Q/5D/3AAA/5r/0/+kAAD/pP+kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/2v/ff/cAAAAAAAAAAAAJgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/RP8N/x//YQAA/4gAAAAAAAAAAAAAAAAAAP/cAAAAAAAAAAAAAAAA/q3+pAAA/qQAAAAA/8EAAAAA/qT+0/6tAAD+yQAA/q0AAP7B/0T/kAAA/4j/Ef7gAAD+9P7nAAAAAP6kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/0/74AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/iP74/1n/fQAAAAAAAAAAAAAAAP/cAAAAAAAAAAAAAAAAAAAAAAAA/2EAAAAA/2EAAAAA/9MAAAAA/2EAAAAAAAD/dQAAAAAAAP/J/07/kAAAAAD/Yf9hAAD/Yf91AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7mAAD/rf8V/4j/kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/30AAAAA/4gAAAAA/9MAAAAA/4j/pAAAAAD/twAAAAAAAP/c/5D/3AAAAAD/ff+IAAD/iP+3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9wAAP74AAD/mgAAAAAAAAAA/2sAAAAAAAAAAP99AAAAAP/cAAAAAAAAAAAAAAAAAAAAAAAA/6QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/5AAAAAA/2sAAP+kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/2H/rf/TAAD/Df5h/vD/YQAA/5AAAAAAAAAAAP+QAAAAAAAAAAAAAAAAAAAAAAAA/uYAAAAA/vAAAAAA/7cAAAAA/vAAAAAAAAD/FQAAAAAAAAAA/x//awAA/5D+5v7wAAD+8P8VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/5D/3P74AAD/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3P/cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/kP9r/7cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9wAAAAA/9wAAP/c/7f/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEEAAP8VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9wAAAAA/7cAAAAAAAAAAAAA/7cAAAAAAAD/wQAAAAAAAP+3AAAAAAAAAAD/3P+3AAD/t//BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/2v/kP+kAAAAJv/cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/wQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/2v/t/99AAD/ff9E/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/0//c/9MAAP/cAAAAAP/c/9P/3AAAAAAAAAAAAAD/yQAA/7cAAAAAAAAAAP/TAAD/0wAAAAAAAP/TAAAAAAAAAEgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVv7JAAD/yf9h/5AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3P7wAAAAAP9E/5AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8pAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3AAA/8EAAAAAAAAAAAAA/8EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/BAAD/wQAAAAAAAP/cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3P7c/2sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7TAAAAAAAAAAAAAP/c/9z/3AAA/9z/3AAAAAAAAP+QAAD/kP/cAAD/awAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/c/9wAAP/cAAAAAACX/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/t/+3/9z/3AAAAAD/3P/cAAAAAP9EAAD/Tv+Q/5D/HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/c/9wAAP/cAAAAAAAA/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/0//c/9wAOQAA/9wAAAAA/9wAAP/c/9wAAP9hAAD/ff+QAAD/YQAAAAD/3P/c/9z/twAAAAAAAAAA/9wAAAAA/9wAAP+I/60AAP91/7cAAAAA/9wAAP/cAAD/3AAAADkAAP/c/9wAAP/c/9wAAP/c/9wAAAAA/9z/3P9hAAAAAP+Q/63/Yf91AAAAAAAA/9wAAAAA/vj/AwAvAAD/0//c/9wAOQAA/9wAAAAA/9wAAP/c/9wAAP9hAAD/ff+QAAD/YQAAAAD/3P/c/9z/twAAAAAAAAAA/9wAAAAA/9wAAP+I/60AAP91/7cAAAAA/9wAAP/cAAD/3AAAADkAAP/c/9wAAP/c/9wAAP/c/9wAAAAA/9z/3P9hAAAAAP+Q/63/Yf91AAAAAAAA/9wAAAAA/vj/AwAvAAD/0//c/9wAOQAA/9wAAAAA/9wAAP/c/9wAAP9hAAD/ff+QAAD/YQAAAAD/3P/c/9z/twAAAAAAAAAA/9wAAAAA/9wAAP+I/60AAP91/7cAAAAA/9wAAP/cAAD/3AAAADkAAP/c/9wAAP/c/9wAAP/c/9wAAAAA/9z/3P9hAAAAAP+Q/63/Yf91AAAAAAAAAAAAAAAA/vj/AwAvAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/63/pP+QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJgAAAAAAAP9r/7cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9wAAP9EAAAAJgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/5D/kP+tAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/6T/kP+3AAD/0//c/9wAOQAA/9wAAAAA/9wAAP/c/9wAAP9hAAD/ff+QAAD/YQAAAAD/3P/c/9z/twAAAAAAAAAA/9wAAAAA/9wAAP+I/60AAP91/7cAAAAAAAAAAP/cAAD/3AAAADkAAAAA/9wAAP/c/9z/3P/cAAAAAAAA/9z/3P9hAAAAAP+Q/63/Yf91AAAAAAAA/9wAAAAA/vj/AgAvAAD/0//c/9wAOQAA/9wAAAAA/9wAAP/c/9wAAP9hAAD/ff+QAAD/YQAAAAD/3P/c/9z/twAAAAAAAAAA/9wAAAAA/9wAAP+I/60AAAAA/7cAAAAAAAAAAP/cAAD/3AAAADkAAAAA/9wAAP/c/9z/3P/cAAAAAAAA/9wAAP9hAAAAAP+Q/63/YQAAAAAAAAAA/9wAAAAA/vj/AgAvAAAAAAAAAAD/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3AAAAAD/kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9z/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9P/yf9EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/ff9E/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/0//c/9MAAP/cAAAAAP/c/9P/3AAAAAAAAAAAAAD/yQAA/7cAAAAAAAAAAP/TAAD/0wAAAAAAAP/TAAAAAAAA/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVv7JAAD/RP8N/x//YQAA/4gAAAAAAAAAAAAAAAAAAP/cAAAAAAAAAAAAAAAA/q3+pAAA/qQAAAAA/8EAAAAA/qT+0/6tAAD+yQAA/q0AAP7B/0T/kAAA/4j+rf6kAAD+pP7JAAAAAP6kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/0/74AAAAAAAAAAD/0/+3AAAAAAAAAEsAcgA5AEsAAP9EAAD/iP+t/5r/DQAAAAAAAAAAAAAAAAAAAAAAAAAAACYAAAAAAAAAAP/JAAAAAP/cAAAAAAAAAAAAAAAAAAAAJgAAAAAAAAAAAAAAAAAAAAAAAAAAAEsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD++P/B/7f/wf/B/7f/wf+3/7cAAAAAAAAAAAAA/4gAAP/cAAAAAAAAAAD/twAAAAAAAP+Q/2v/kAAAAAAAAP+3/7cAAP+3AAAAAP59/7cAAAAA/7f/awAAAAAAAAAAAAAAAAAAAAAAAAAA/7cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJv+3/5D/t/+3/7cAL/+Q/5AAAP7mAAD+iP8D/7f+iAAAAAAAAAAAAAD/3AAAAAAAAP+3/7f/twAAAAAAAP8V/zwAAP+QAAAAAAAm/5AAAAAA/7f/twAAAAAAAAAAAAAAAAAAAAAAAAAA/7cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAXgAOACIAIwAkACUAJwAoACkAKwAsAC0AMAAxADIAMwA0ADUANgA3ADgAOQA6ADsARgBHAEwATwBQAFMAVwBYAFkAWgBrAHsAgACBAIIAgwCEAIYAhwCQAJIAkwCUAJUAlgCZAJoAmwCcAJ0AngCfAKgAqQCqAKsAsACxALIAswC0ALUAtgC9AL8AwADCAMQAxgDMAM4A0ADbAN4A+QD9AQABCAEUARUBGAEZAR4BIAEkAS4BOAE9AjUCQQJDAAIATgAiACIAAQAjACMAAgAkACQAAwAlACUABAAnACcABQAoACgABgApACkABwArACsACAAsACwACQAtAC0ACgAwADAACwAxADEADAAyADIADQAzADMADgA0ADQADwA1ADUAEAA2ADYAEQA3ADcAEgA4ADgAEwA5ADkAFAA6ADoAFQA7ADsAFgBGAEYAFwBHAEcAGABMAEwAGQBPAE8AGgBQAFAAGwBTAFMAHABXAFcAHQBYAFgAHgBZAFkAHwBaAFoAIABrAGsAIQB7AHsAIgCAAIAAIwCBAIIAJACDAIMAJQCEAIQAJACGAIYAJgCHAIcAJwCQAJAABACSAJYACwCZAJwAEQCdAJ0AFQCeAJ4AKACfAJ8AKQCoAKsAFwCwALAAKgCxALEAGgCyALYAGwC9AL0AIAC/AL8AIADAAMAAKwDCAMIAKwDEAMQALADGAMYAJwDMAMwAJwDOAM4ABADQANAALQDbANsAFwDeAN4ABgD5APkACgD9AP0ACgEAAQAALgEIAQgAGgEUARQADgEVARUAHAEYARgADgEZARkALwEeAR4ADwEgASAADwEkASQAMAEuAS4AEQE4ATgAFQE9AT0AFgI1AjUAMQJBAkEAMgJDAkMAMwACAJkADgAOAAEADwAPAAIAGwAbAAMAIgAiAAQAIwAjAAUAJAAkAAYAJQAlAAcAJwAnAAgAKAAoAAkAKQApAAgAKwArAAoALAAtAAgAMAAwAAsAMQAxAAgAMgAyAAwAMwAzAAgANAA0AA0ANQA1AA4ANgA2AA8ANwA3ABAAOAA4ABEAOQA5ABIAOgA6ABMAOwA7ABQAQgBCABUARABEABYARQBFABcARgBGABgARwBHABkASABJABoASgBKABsATQBNABwATgBOABoATwBPAB0AUABQAB4AUgBSABcAUwBTAB8AVABUACAAVQBVACEAVgBWACIAVwBXACMAWABYACQAWQBZACUAWgBaACYAawBrACcAewB7ACgAgACEAAQAhgCGACkAhwCHACoAkgCWAAsAmQCcAA8AnQCdABMAngCfAAgAoACgACsAoQChABUAogClACsApwCnABYAqACoACwAqQCpABgAqgCrACwAsACwAC0AsQCxAB0AsgCyAC4AswCzAB4AtAC2AC4AuQC5AC8AugC6ACIAuwC8AC8AvQC9ACYAvwC/ACYAwADAADAAwQDBADEAwgDCADAAwwDDADEAxADEADAAxQDFADEAxgDGAAYAxwDHADIAyADIADMAyQDJADQAygDKADMAywDLADUAzADMAAYAzQDNADIAzgDOAAcAzwDPADYA0QDRADcA0wDTADgA1QDVADgA1wDXADgA2QDZADgA2wDbABgA3ADcADMA3gDeADkA3wDfABoA4ADgADMA4gDiADoA7wDvADsA8wDzADsA+QD5AAgA/QD9AAgBCAEIAB0BDAEMADMBDQENADwBDgEOADMBDwEPADwBEAEQAD0BEQERADwBFAEUAAgBFQEVAB8BFwEXADsBGAEYAAgBGQEZAB8BGgEaAA0BHAEcAA0BHgEeAA0BHwEfACABIAEgAA0BIQEhACABIgEiAD4BIwEjADUBJAEkAA4BJQElACEBJgEmAD8BKQEpAEABKwErAEABLQEtAEABLgEuAA8BLwEvACIBMQExAEABMwEzAEABNAE0AEEBNQE1AEIBNgE2AEMBNwE3AEQBOAE4ABMBPQE9ABQBhgGGADQBqgGqAEUBqwGrAEYBrAGsAEUBrQGtAEYB2AHYAA0B2gHaAEcB2wHbADQB7gHuADMB7wHvAEgB8QHxADQB8gHyAEkB8wHzAEoCQQJBAEsCQgJCAEwCQwJDAE0AAAABAAAACgDCANAAFERGTFQAemFyYWIAtGFybW4AtGJyYWkAtGNhbnMAtGNoZXIAtGN5cmwAtGdlb3IAtGdyZWsAtGhhbmkAtGhlYnIAtGthbmEAtGxhbyAAtGxhdG4AhG1hdGgAtG5rbyAAtG9nYW0AtHJ1bnIAtHRmbmcAtHRoYWkAtAAEAAAAAP//AAAAAAAGSVNNIAAoS1NNIAAoTFNNIAAoTlNNIAAoU0tTIAAoU1NNIAAoAAD//wABAAAAAAAAAAFsb2NsAAgAAAABAAAAAQAEAAEAAAABAAgAAQAGAakAAQABAQoAAQAAAAoA4ADoAFAAPAwAB90AAAAAAoIAAARgAAAF1QAAAAAAAARgAAAAAAAAAAAAAAAAAAAEYAAAAAAAAAFoAAAEYAAAAFUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQ4AAAJ2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABaAAABDgAAAFoAAABaAAABDgAAAAAAAAAAAAABDgAAAFoAAABaAAABDgAAAFoAAABaAAAAWgAAAXIAAABaAAAAWgAAAjgAAPuPAAAAPAAAAAAAAAAAACgAIgA2AAgABABCAGoAkgC6AOIBHgE8AXgBlgG0AdIB0gABAAgACQAKADwAPgBcAF0AXgI7AAEABAAeAEAAbwJjAAQAAAAAAAAAAwKVAAAAKAl1AAAClAAoACgJjQABApMAKAAACZYAAAAEAAAAAAAAAAMCmAAAACgJdQAAApcAKAAoCY0AAQKWACgAAAmWAAAABAAAAAAAAAADApsAAAAoCXUAAAKaACgAKAmNAAECmQAoAAAJcQAAAAQAAAAAAAAAAwKeAAAAKAlmAAACnQAoACgJfgABApwAKAAACXEAAAAEAAAAAAAAAAUCoQAAACgJcgAAAqIAKAAoCZgAAQKgACgAKAmKAAACogAoACgJmAABAp8AKAAACYMAAAAEAAAAAAAAAAIAXQAAACgIAAAAAF0AKAAACAAAAQAEAAAAAAAAAAUCpQAAACgJcgAAAqIAKAAoCZgAAQKkACgAKAmKAAACogAoACgJmAABAqMAKAAACYMAAAAEAAAAAAAAAAICOwAAACgIAAAAAjsAKAAACAAAAQAEAAAAAAAAAAIAHgAAACgFAgAAAB4AKAAABQIAAQAEAAAAAAAAAAIAQAAAACgEKAAAAEAAKAAABCgAAQAEAAAAAAAAAAIAbwAAACgCVgAAAG8AKAAAAlYAAQ==";
var DEJAVU_SANS_BOLD = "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z/6LAXUBMQLd/n0BgwD////A/hsG4AdqECYCZAAAEAYCZQAAAAIAbP/kA4QGYQARACMAAAENAQclESMRBSctATcFETMRJRMNAQclESMRBSctATcFETMRJQOE/vgBCD3+9oj+9T0BC/71PQELiAEKPf74AQg9/vaI/vU9AQv+9T0BC4gBCgVvi4txk/7tAROTcYuLcJEBE/7tkfwMi4txk/7tAROTcYuLcJEBE/7tkQD//wA9/0IEPAXVECcAEACqAAAQJwAPAgP/+BAHAA//bAPVAAEAZAGyB5wDUgAcAAABFQ4BIyInJicmJyYjIgYHNT4BMzIXHgEXFjMyNgecoOaQrMsVDAoX6YyE3JSh5ZCZ3hcUF+mMgtcDUvRQRToGAwMGPU1T9FBFOgYGBj1LAP///8D+FAbg/1gQBwJlAAD37gABATgAyAV8BQ0AFwAAAREjEQcnNyE1ISc3FxEzETcXByEVIRcHA77I2I3X/tABMdiN2MjYjdgBMf7Q140B+f7PATHYjtfI2I7YATH+ztmO2MjXjgADAOEAvwSXBSkAAwAHAAsAABMRIRETESERAREhEeEBXvoBXv6iAV4CTwFK/rb+cAFK/rYDIAFK/rb//wAoBGAGUAXVECcCVwRlAAAQJwJXAXcAABAmAlcAABAHAlcC7gAAAAQAmwArBhkFqgADAAcACwAPAAABESERIREhERMRIREBESERBO0BLPqCASz9ASz+1AEsAlQBLP7UASz+1AIqASz+1PutASz+1AAABQECAJIFsgVCAAMABwALAA8AEwAAAREhERMRIREBESERAREhEQERIRECxAEslgEs/tQBLPtkASz+wAEsAlQBLP7U/j4BLP7UA4QBLP7U/JABLP7UA3ABLP7UAAACANEAAAI9BdUAAwAHAAATIREhAyERIdUBaP6YBAFo/pgF1f59/TH+fQAEAGT+pAaTBzAAAwAHAAsADwAAEyERIQEhESEBIREhESERIWQBaf6XBMYBaf6X/Z0Baf6XAWn+lwOq/oABgP6ABQb+gPp0/oAAAAUAcAAABkQF1QADAAcACwAPABsAACURIREBESERAREhEQERIREBESMRITUhETMRIRUEhgEs/tQBLPtkASz+wAEsAaTw/Y4CcvACcpIBLP7UA4QBLP7U/JABLP7UA3ABLP7U/lz9jgJy8AJz/Y3wAAAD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af9qN2p7ap5qxWrcavRrOGtFa1JrX2tsa3lrhgABAAAAAl64INzjvl8PPPUAHwgAAAAAANPCK/kAAAAA08Ir+fdy/K4PzQllAAEACAAAAAAAAAAABM0AZgLJAAADpgEfBCsAwwa0AIsFkQCgCAQAQgb6AHsCcwDDA6gAsAOoAKQELwApBrQA2QMKAG0DUgBvAwoA0QLsAAAFkQBiBZEA5wWRAKIFkQCJBZEAXAWRAJ4FkQB/BZEAiQWRAH0FkQBqAzMA5QMzAIEGtADZBrQA2Qa0ANkEpACNCAAAhwYxAAoGGQC8Bd8AZgakALwFdwC8BXcAvAaRAGYGsgC8AvoAvAL6/40GMwC8BRkAvAf2ALwGsgC8Bs0AZgXdALwGzQBmBikAvAXDAJMFdQAKBn8AvAYxAAoI0wA9BisAJwXL/+wFzQBcA6gAsALsAAADqACLBrQAzwQAAAAEAABeBWYAWAW6AKwEvgBYBboAXAVtAFgDewAnBboAXAWyAKwCvgCsAr7/vAVSAKwCvgCsCFYAqgWyAKwFfwBYBboArAW6AFwD8gCsBMMAagPTABsFsgCgBTcAHwdkAEgFKQAfBTcAGQSoAFwFsgEAAuwBBAWyAQAGtADZAskAAAOmAR8FkQCuBZEAfQUXAEoFkQAZAuwBBAQAAA4EAADFCAABGwSDAJ4FKwCeBrQA2QNSAG8IAAEbBAAAxQQAALIGtADZA4EAbQOBAFoEAAFtBeMArgUXAIEDCgDRBAABBgOBAHsEgwB1BSsAwQhIAGQISABkCEgAaASkAI0GMQAKBjEACgYxAAoGMQAKBjEACgYxAAoIrgAABd8AZgV3ALwFdwC8BXcAvAV3ALwC+gAWAvoAvAL6AAMC+gBBBrQAIQayALwGzQBmBs0AZgbNAGYGzQBmBs0AZga0AQAGzQAtBn8AvAZ/ALwGfwC8Bn8AvAXL/+wF5wC8BcEArAVmAFgFZgBYBWYAWAVmAFgFZgBYBWYAWAhiAFgEvgBYBW0AWAVtAFgFbQBYBW0AWAK+/9UCvgCsAr7/5QK+ACMFfwBYBbIArAV/AFgFfwBYBX8AWAV/AFgFfwBYBrQA2QV/AE4FsgCgBbIAoAWyAKAFsgCgBTcAGQW6AKwFNwAZBjEACgVmAFgGMQAKBWYAWAYxAAoFZgBYBd8AZgS+AFgF3wBmBL4AWAXfAGYEvgBYBd8AZgS+AFgGpAC8BboAXAa0ACEFugBcBXcAvAVtAFgFdwC8BW0AWAV3ALwFbQBYBXcAvAVtAFgFdwC8BW0AWAaRAGYFugBcBpEAZgW6AFwGkQBmBboAXAaRAGYFugBcBrIAvAWy/+0HygC8BlIApgL6ACACvgADAvoAQQK+ACQC+gAsAr4ADwL6ALwCvgCsAvoAvAK+AKwF9AC8BXwArAL6/40Cvv+8BjMAvAVSAKwFUgCsBRkAvAK+AKwFGQC8Ar4AkQUZALwD1gCsBRkAvAR0AKwFI/+kAvj/2wayALwFsgCsBrIAvAWyAKwGsgC8BbIArAfdAGkGsgCsBbIArAbNAGYFfwBYBs0AZgV/AFgGzQBmBX8AWAlWAGYIwQBYBikAvAPyAKwGKQC8A/IAkQYpALwD8gCsBcMAkwTDAGoFwwCTBMMAagXDAJMEwwBqBcMAkwTDAGoFdQAKA9MAGwV1AAoD0wAbBXUACgPTABsGfwC8BbIAoAZ/ALwFsgCgBn8AvAWyAKAGfwC8BbIAoAZ/ALwFsgCgBn8AvAWyAKAI0wA9B2QASAXL/+wFNwAZBcv/7AXNAFwEqABcBc0AXASoAFwFzQBcBKgAXAN7ACcFugASBn3/dAYZALwFugCsBhkAUQW6ADQF3wBmBd8AZgS+AFgGtAAhBwj/dAYOAJAFugBcBYAAWAV3ALwGywBoBZEAiQV3/40De/+LBpEAZgZYAAUIXACsA3wAvAMdAAoGMwC8BVIArALiAAoEvP/qCFYAqgay/40FsgCsBs0AZgb9AGwFfwBfCKkAZgdMAFgGQf90BboArAYpALwFwwA1BMMAHwV3ALwEav/AA9MAGwWnAB4D0wAbBXUACgavALsFsgCaBs0ANwaCALwGYf/sBjoAGQXNAFwEqABcBi4AlAYuAFQFIABMBKgAdQWRAKIGLgBUBSAATASVAEoFugCsAvoAvAVFALwEWgAKAvoAygxxALwLTAC8CmIAXAgTALwH1wC8BXwArAmsALwJcAC8CHAArAYxAAoFZgBYAvoABgK+AAQGzQBmBX8AWAZ/ALwFsgCgBn8AvAWyAKAGfwC8BbIAoAZ/ALwFsgCgBn8AvAWyAKAFbQBYBjEACgVmAFgGMQAKBWYAWAiuAAAIYgBYBpEAZgW6AFwGkQBmBboAXAYzALwFUv/1Bs0AZgV/AFgGzQBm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Pw8DPg4DPTwNBT0WAzwNAztkAzr+AzkUAzj+AzcTAzY1GgU2JQM1NBQFNRoDNcAENAoNBTQUAzSABDMyDAUzFAMzQAQyDAMxMKYFMf4DMAERBTCmAy8MAy4TAy0sOgUt+gMsFSUFLDoDK2QDKmQDKf4DKBUDJxcRBSceAyYgAyUeAyQjEQVAKyQeAyMRAyIADQUi+gMhDwMhQAQgFAMfCgMeHgMdHBkFHSUDHA8TBRwZAxy4AQBAkQQbDQMaGUsFGn0DGQERBRlLAxj+AxcRAxYVJQUW+gMVAREFFSUDFGQDExEDEv4DEQERBRH+AxBkAw8OEAUPEwMPwAQOEAMOgAQNAREFDfoDDDIDCwoNBQsWAwuABAoNAwpABAn+Awj+Awf+AwYFCgUG/gMFCgMFQAQE+gMDZAMCAREFAv4DAQANBQERAwANAwG4AWSFjQErKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrACsrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKx0AAWYBMwFmALwA6QAAAT0AogD6Ax8AAgACAGYBZgACAAIArAFUAOwAvABiAWYBgQSFAVQBZgFtBKQAAgFmAH8EzQAAAAIBMwBiAHEAAAAlBKQBvAC6AOUAZgGBAY0FSAVaAWYBbQAAAAAAAgACAPYFwwHwBTkCOQBYBG0EPQSyBIEEsgFmAXUEZgSBALAEZgQ5AtEEnAR7BM8EewBYATMBZgFMAWYBTAACAKwAmgFKASMAmgKaAUQBGQFEAs0AwQAAAWYBPwGaATsFywXLANUA1QFQAKwArAB3AgoBxwHyAS8BWAGyASMA9gD2AR8BLwE1AjUB7gHnATMAmADRA1gFCgCaAI8BEgCYALwAzQDlAOUA8gBzBAABZgCPBdUCKwXVAMMA4QDXAOUAAABqAQIAAAAdAy0F1QXVBfAAqABqAOwA4QECBdUGFAchBGYC+ADsAYMCpgL4ASMBAgECARIBHwMfAF4DzQRgBMcEiQDsAbwAugECAzMDHwNCAzMDXAESAR8F1QGaAJoA4QZmAXkEYARgBGAEewAAAOwCwwK4As0AvgDdANUAAABqAlwCewKaAN0BrgG6ARIAAACFAa4EYAdiBBsAmgaaBFgA7gCaApoA0QLNAZoBUAXLBcsAiwCLBjEA9gQGAPADTAFgBKgAwQAAACUFwQEAASEHSgYSAJYBSgeDAKgAAAM3AHsAFAAAAMkBAAXBBcEFwQXBAQABCAYdAJYEJwOeAOwBAgJ9ATMAmADRA1gBeQDNAjkDYgCcAJwAnACTAbgAkwC4AHMAABQAAyYAAAAHAFoAAwABBAkAAAEwAAAAAwABBAkAAQAWATAAAwABBAkAAgAIAUYAAwABBAkAAwAgAU4AAwABBAkABAAgAU4AAwABBAkABQAYAW4AAwABBAkABgAeAYYAQwBvAHAAeQByAGkAZwBoAHQAIAAoAGMAKQAgADIAMAAwADMAIABiAHkAIABCAGkAdABzAHQAcgBlAGEAbQAsACAASQBuAGMALgAgAEEAbABsACAAUgBpAGcAaAB0AHMAIABSAGUAcwBlAHIAdgBlAGQALgAKAEMAbwBwAHkAcgBpAGcAaAB0ACAAKABjACkAIAAyADAAMAA2ACAAYgB5ACAAVABhAHYAbQBqAG8AbgBnACAAQgBhAGgALgAgAEEAbABsACAAUgBpAGcAaAB0AHMAIABSAGUAcwBlAHIAdgBlAGQALgAKAEQAZQBqAGEAVgB1ACAAYwBoAGEAbgBnAGUAcwAgAGEAcgBlACAAaQBuACAAcAB1AGIAbABpAGMAIABkAG8AbQBhAGkAbgAKAEQAZQBqAGEAVgB1ACAAUwBhAG4AcwBCAG8AbABkAEQAZQBqAGEAVgB1ACAAUwBhAG4AcwAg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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAI0AAABWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/yQAAAAD/yQAAAAAAAAAAAAAAAAAAAAAAAAAA/8n/yf/TAAAAAAAAAAAAAP/JAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7TAAD+3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFYAAAAmAAAAAP9ZAAD/WQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP99AAD/fQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP9hAAD/RAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/TACb/0wAA/9wAAAAAAAAAAAAAAAD/3AAA/7f/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAmAAAAJgAmAAAAAAAAAAAAAP9h/8H/df+kAAD/PAAAAAAAAAAAAAAAAAAAAAAAAP+3AAD/twAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP9h/2H/wQAA/6T/PP+3/0QAcv9EAHIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/woAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/7cAAP6t/7f+5v9hAAD+wQAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/dQAA/7cAAAAAAAAAAAAAAAAAAAAAAAD/twAAAAAAAAAA/q0AAAAAAAAAAAAA/q0AAP6IAAAAAP7c/tP+yf+Q/2EAAAAAAAAAAAAvAAAAAAAAAAAAAP74/vD+8AAAAAD+8P8f/vD/HwAA/x//DQAAAAD++P88/vD+8P9h/x8AAAAAAAAAAP9hAAAAAAAAAC8AAAAAAAAAAAAAAAD++AAA/vgAAAAAAAAAAAAA/xUAAP+kAAAAAAAAAAAAJgAAAAAASwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP74AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP5hAAD+5v8pAAD+mgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/mEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/vgAAP+kAAAAAAAAAAAAAAAAAAAAJgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQBUAA4AIgAjACQAJQAnACgALAAtADAAMQAyADMANAA1ADYANwA4ADkAOgA7AEIARwBMAFMAVwBYAFoAgACBAIIAgwCEAIYAhwCQAJIAkwCUAJUAlgCYAJkAmgCbAJwAnQCgAKEAogCjAKQApQC9AL8AwADCAMQAxgDIAMoAzADOANAA3gD5AP0BAAEBARQBFQEYARkBHgEgASQBLgE4AT0CNQI9Aj8CQQJDAAIAQgAiACIAAQAjACMAAgAkACQAAwAlACUABAAnACcABQAoACgABgAsACwABwAtAC0ACAAwADAACQAxADEACgAyADIACwAzADMADAA0ADQADQA1ADUADgA2ADYADwA3ADcAEAA4ADgAEQA5ADkAEgA6ADoAEwA7ADsAFABCAEIAFQBHAEcAFgBMAEwAFwBTAFMAGABXAFcAGQBYAFgAGgBaAFoAGwCAAIQAAQCGAIYAFACHAIcAAwCQAJAABACSAJYACQCYAJgAHACZAJwADwCdAJ0AEwCgAKUAFQC9AL0AGwC/AL8AGwDAAMAAAQDCAMIAAQDEAMQAHQDGAMYAAwDIAMgAAwDKAMoAAwDMAMwAAwDOAM4ABADQANAABADeAN4ABgD5APkACAD9AP0ACAEAAQAAHgEBAQEAHwEUARQADAEVARUAGAEYARgADAEZARkAGAEeAR4ADQEgASAADQEkASQAIAEuAS4ADwE4ATgAEwE9AT0AFAI9Aj0AIQI/Aj8AIgJBAkEAIwJDAkMAIgACAG0ADQANAAEADgAOAAIADwAPAAMAGwAcAAQAIgAiAAUAJAAkAAYAKwArAAcAMAAwAAgANAA0AAkANQA1AAoANgA2AAsANwA3AAwAOAA4AA0AOQA5AA4AOgA6AA8AQgBCABAARABEABEARgBGABIASgBKABMATQBNABQAUABQABUAUwBTABYAVABUABcAVgBWABgAVwBXABkAWABYABoAWgBaABsAgACEAAUAhgCGABwAhwCHAAYAkgCWAAgAmACYAB0AmQCcAAsAnQCdAA8AoACgAB4AoQChABAAogClAB4ApgCmAB8ApwCnABEAqACoACAAqQCpABIAqgCrACAAsgCyACEAswCzABUAtAC2ACEAuAC4ACIAuQC5ACMAugC6ABgAuwC8ACMAvQC9ABsAvwC/ABsAwADAACQAwQDBACUAwgDCACQAwwDDACUAxADEACQAxQDFACUAxgDGAAYAxwDHABEAzADMAAYAzQDNABEA0wDTACYA1QDVACYA1wDXACYA2QDZACYA2wDbABIBDQENACYBDwEPACYBEQERACYBEgESACcBEwETACgBFQEVABYBFwEXACkBGQEZABYBGgEaACoBHAEcACoBHgEeAAkBHwEfABcBIAEgAAkBIQEhABcBIgEiACsBJAEkACwBKAEoAC0BKQEpAC4BKgEqAC0BKwErAC4BLAEsAC0BLQEtAC4BLgEuAAsBLwEvABgBMAEwAC0BMQExAC4BMwEzAC4BNAE0AC8BNgE2ADABNwE3ADEBOAE4AA8BowGjACUBqwGrACYBrQGtACYB2AHYACoB2gHaACsB7wHvACYB8gHyADAB8wHzADECPgI+ADICPwI/ADMCQgJCADQCQwJDADUAAAABAAAACgDCANAAFERGTFQAemFyYWIAtGFybW4AtGJyYWkAtGNhbnMAtGNoZXIAtGN5cmwAtGdlb3IAtGdyZWsAtGhhbmkAtGhlYnIAtGthbmEAtGxhbyAAtGxhdG4AhG1hdGgAtG5rbyAAtG9nYW0AtHJ1bnIAtHRmbmcAtHRoYWkAtAAEAAAAAP//AAAAAAAGSVNNIAAoS1NNIAAoTFNNIAAoTlNNIAAoU0tTIAAoU1NNIAAoAAD//wABAAAAAAAAAAFsb2NsAAgAAAABAAAAAQAEAAEAAAABAAgAAQAGAZYAAQABAQo=";
var DEJAVU_SANS_OBLIQUE = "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BRcAgQUXAL4FFwBEBRcAWgKyAGoCsgACBrQA2Qa0ANkGtADZBD8A/AgAAHcFef+TBX0ANwWWAFYGKQA3BQ4ANwSaADcGMwBcBgQANwJcADcCXP6wBT8ANwR1ADcG5wA3BfwANwZMAFIE0wA3BkwAVAWPADcFFAAMBOMAWAXbAHcFeQCgB+kAxQV7/6gE4wCBBXv/0wMfAFICsgCuAx//sga0ANkEAP/sBAABhQTnAFQFFABKBGYAXgUUAF4E7ABeAtEAiwUUAEIFEgBIAjkASAI5/xkEogBIAjkASAfLAEgFEgBIBOUAXgUU//oFFABeA0oASAQrABcDIwCDBRIAdQS8AJMGiwCuBLz/ywS8/80EM//6BRcA+AKyAQQFFwAOBrQA2QKLAAADNQCuBRcAmAUXADEFFwBeBRcAXAKyAQQEAAAZBAABeQgAARsDxQBSBPAAfwa0ANkC4wBcCAABGwQAAX0EAADDBrQA2QM1AEoDNQAhBAACBAUX/+UFFwCgAosA6QQAAGQDNQCHA8UAUgTwAH8HwQCHB8EAhwfBACEEPwBMBXn/kwV5/5MFef+TBXn/kwV5/5MFef+TB8v/pAWWAFYFDgA3BQ4ANwUOADcFDgA3AlwANwJcADcCXAA3AlwANwYzAAAF/AA3BkwAUgZMAFIGTABSBkwAUgZMAFIGtAEZBkz/ugXbAHcF2wB3BdsAdwXbAHcE4wCBBN0ANwUKAGAE5wBUBOcAVATnAFQE5wBUBOcAVATnAFQH9gBUBGYAXgTsAF4E7ABeBOwAXgTsAF4COQBIAjkASAI5AEgCOQBIBOUAXAUSAEgE5QBeBOUAXgTlAF4E5QBeBOUAXga0ANkE5f/jBRIAdQUSAHUFEgB1BRIAdQS8/80FFP/6BLz/zQV5/5ME5wBUBXn/kwTnAFQFef+TBOcAVAWWAFYEZgBeBZYAVgRmAF4FlgBWBGYAXgWWAFYEZgBeBikANwUUAF4GMwAABRQAXgUOADcE7ABeBQ4ANwTsAF4FDgA3BOwAXgUOADcE7ABeBQ4ANwTsAF4GMwBcBRQAQgYzAFwFFABCBjMAXAUUAEIGMwBcBRQAQgYEADcFEgBIB1QA4AWPAF4CXAA3AjkASAJcADcCOQBIAlwANwI5AEgCXP/yAjn/8AJcADcCOQBIBLgANwRyAEgCXP6wAjn/GQU/ADcEogBIBKIATQR1ADcCOQBIBHUANwI5ACgEdQA3AjkASAR1ADcCOQBIBH//1wJMACMF/AA3BRIASAX8ADcFEgBIBfwANwUSAEgGggCZBfwAXgUSAEgGTABSBOUAXgZMAFIE5QBeBkwAUgTlAF4IjwBeCDkAXgWPADcDSgBIBY8ANwNKACgFjwA3A0oASAUUAAwEKwAXBRQADAQrABcFFAAMBCsAFwUUAAwEKwAXBOMAWAMjAH8E4wBYAyMAgwTjAGoDIwAgBdsAdwUSAHUF2wB3BRIAdQXbAHcFEgB1BdsAdwUSAHUF2wB3BRIAdQXbAHcFEgB1B+kAxQaLAK4E4wCBBLz/zQTjAIEFe//TBDP/+gV7/9MEM//6BXv/0wQz//oC0QCLBRQAJgXhAGkFfQA4BRQAJgV9AFcFFABIBaAAgAWWAE8EZgBQBjMAAAaNAGkFfQCNBRQASQTlAHEFDgCDBkwAaQTqAPgEmv7dAtH+vgYzAE8FfgDDB98AIgLUAJwCXAABBfcANQSiACMCOf/7BLz/pgfLAHoF/P7dBRIAdAZMAFIHTgBGBOUAYweCAHMF5QCYBTcAaQUU//kFjwBRBRQABAQrABYFDgA4ArD/iQMjAJME4wBZAyMAXgTjAJIGtQByBRIAdwYdAFYFxACcBfMAigXYAAkFe//LBDP/6wVUAC8FVAAfBJ8AKwQz/+4FFwACBVQAIASf/98EFf/XBRT/9QJcAA4D8AAOA6z/5gJdADYLpAA3ClwANwlHAF4G0QA3Bq4ANwRyAEgIWAA3CDUANwdLAEgFef+TBOcAVAJcADcCOQBIBkwAUgTlAF4F2wB3BRIAdQXbAHcFEgB1BdsAdwUSAHUF2wB3BRIAdQXbAHcFEgB1BOwAaAV5/5ME5wBUBXn/kwTnAFQHy/+kB/YAVAYzAFwFFABCBjMAXAUUAEIFPwA3BKIASAZMAFIE5QBeBkwAUgTlAF4FVAAvBDP/nwI5/xkLpAA3ClwANwlHAF4GMwBcBRQAQgjnADsFdf/kBfwANwUSAEgFef+TBOcAVAfL/6QH9gBUBkz/ugTl/+MFef+TBOcAVAV5/5ME5wBUBQ4ANwTsAF4FDgA3BOwAXgJcADcCOQAuAlwANwI5AEgGTABSBOUAXgZMAFIE5QBeBY8ANwNKAEgFjwA3A0oASAXbAHcFEgB1BdsAdwUSAHUFFAAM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/kBwAzh9Azc2QgU2BC0FNkIDNf4DNP4DMzoDMvoDMAwDL/4DLf4DLP4DKwQtBSsxAyoQAykDEAUpIwMoHgMnJg4FJ2QDJg4DJQEKBSUyAyQMGAUkfQMjBToFI/4DIgwYBSK7AyEDEAUhGwMgHwsFIA8DILj/wECaBB8LAx4JAx5ABB0QAxwFOgUclgMblgMaGSUFGmQDGRgSBRklAxgSAxcWJQUXQQMWJQMV/gMU/gMT+gMSERkFEv4DEQMQBREZAxD+Aw/+Aw4FOgUOlgMNDBgFDX0DDAsMBQwYAwsMAwr+AwgFOgUIlgMGAxAFBv4DBQQtBQU6AwQDEAUELQMDEAMCAQoFAhgDAQoDAUAEABwDAbgBZIWNASsrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrACsrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrHQAAASMBLwC4AMsAuADBAKoAxwLHAKAANwA3AFIAvgGJAi0AywCmAIcA2QUCALQAnAE5ARQBOQA3ANMGFAZ5BYUFqADLAFwAuABIAS8A2QCTAAAAywC4ALgAfwJ7AlAAZgDHBc0AmgCaAG8AywC4APAAugGDANUAmADLAkgA9gCDA1QAjwCPAJoAcwQABdUBCgD+AisApAC0AJwAnAAAAGIAAAAdAy0F1QXVBdUF8AB/AHsAVACkBrgGFAHTALgAywCmAcMB7ADpAKAA0wNcA3EAYgCcAKgBhQQjBKgESACPATkBFAE5A2AAjwKDAZoEYARgBGAEewAAAncAnARgAaoGFADFAH8CewAAAlAFzQBmALwAZgB3AM0BOwGFA4kAjwB7AAAAHQXVAM0HSgQvAJwAnAAAB30DNQBvAAAAbwCuALIALQOWAnsA9gCDA1QGZgCcAmYAjwL2A3EAzQNEACkAZgBzAAAUAACWABUAAAAHAFoAAwABBAkAAAEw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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9wAAAAAAAD/yQAAAAAAAAAAAAAAAAAAAAD++P7m/07/Yf/c/9wAAAAAAAAAAAAAAAAAAAAA/0QAAP8f/9wAAAAA/0QAAAAAAAAAAP/c/0T/HwAA/9wAAAAAAAAAAAAA/9MAAAAAAAD/mgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/c/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAjQBeAAD/RP+QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/1kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP99AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/Yf+3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACYAAAAmAAAAAAAAAAAAAP9rAAD/mv/cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3AAA/9wAAAAA/vAAAAAA/9wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/rQAmACYAAAAAAAAAAAAAAAAAAAAAAAD/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/2sASwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8NAAAAAAAAAAAAAAAAAEsAAAAAAC8AAAAAAAAAAAAAAAAAAAAAAAAAAP7TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP+3/7f/twAA/x8AAP74/2sAAP6tAAAAAAAAAAAAAAAAAAD/kP+3/6QAAP/JAAAAAAAA/7cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/t/+3/7cAAP8fAAD++P9rAAD+rQAAAAAAAAAAAAAAAAAA/2v/t/+QAAD/yQAAAAAAAP+3AAAAAAAAAAAAAAAAAAAAAQA+AA4AIgAjACQAJwAsAC0AMAAxADIANAA1ADcAOAA5ADoAOwBHAFMAVwBYAFoAgACBAIIAgwCEAIYAhwCQAJIAkwCUAJUAlgCYAJ0AngC9AL8AwADCAMQAxgDIAMoAzAD5AP0BAQEVARkBHgEgASQBOAE9AjQCPAI+AkACQgACADYAIgAiAAEAIwAjAAIAJAAkAAMAJwAnAAQALAAsAAUALQAtAAYAMAAwAAcAMQAxAAgAMgAyAAkANAA0AAoANQA1AAsANwA3AAwAOAA4AA0AOQA5AA4AOgA6AA8AOwA7ABAARwBHABEAUwBTABIAVwBXABMAWABYABQAWgBaABUAgACBAAEAggCCABYAgwCEAAEAhgCGABcAhwCHAAMAkACQAAkAkgCWAAcAmACYABgAnQCdAA8AngCeABkAvQC9ABUAvwC/ABUAwADAAAEAwgDCAAEAxADEAAEAxgDGAAMAyADIAAMAygDKAAMAzADMAAMA+QD5AAYA/QD9AAYBAQEBAAYBFQEVABIBGQEZABIBHgEeAAoBIAEgAAoBJAEkAAsBOAE4AA8BPQE9ABACPAI8ABoCPgI+ABsCQAJAABoCQgJCABwAAgBQAA0ADQABAA4ADgACAA8ADwABABsAHAADACIAIgAEACQAJAAFADAAMAAGADIAMgAHADQANAAIADUANQAJADYANgAKADcANwALADgAOAAMADkAOQANADoAOgAOAEIAQgAPAEQARAAQAEYARgARAEcARwAHAEoASgASAFAAUAARAFMAUwATAFQAVAAUAFYAVgAVAFcAVwAWAFgAWAAXAFoAWgAYAIAAhAAEAIYAhgAZAIcAhwAFAJIAlgAGAJgAmAAaAJkAnAAKAJ0AnQAOAKAApQAPAKYApgAbAKcApwAQAKgAqwARALIAtgARALgAuAAcALkAvAAVAL0AvQAYAL8AvwAYAMAAwAAdAMIAwgAdAMQAxAAdAMYAxgAFAMcAxwAQAMwAzAAFAM0AzQAQANsA2wARARIBEgAeARMBEwAcARUBFQATARkBGQATARoBGgAfARwBHAAfAR4BHgAIAR8BHwAUASABIAAIASEBIQAUASIBIgAgASQBJAAJASkBKQAhASsBKwAhAS0BLQAhAS4BLgAKAS8BLwAVATEBMQAhATMBMwAhATQBNAAiATYBNgAjATgBOAAOAdgB2AAfAdoB2gAgAfIB8gAjAjwCPAAkAj0CPQAlAkACQAAkAkECQQAlAAEAAAAKAMIA0AAUREZMVAB6YXJhYgC0YXJtbgC0YnJhaQC0Y2FucwC0Y2hlcgC0Y3lybAC0Z2VvcgC0Z3JlawC0aGFuaQC0aGVicgC0a2FuYQC0bGFvIAC0bGF0bgCEbWF0aAC0bmtvIAC0b2dhbQC0cnVucgC0dGZuZwC0dGhhaQC0AAQAAAAA//8AAAAAAAZJU00gAChLU00gAChMU00gAChOU00gAChTS1MgAChTU00gACgAAP//AAEAAAAAAAAAAWxvY2wACAAAAAEAAAABAAQAAQAAAAEACAABAAYBlQABAAEBCg==";

// ../../packages/core-docs/src/imagem.ts
function dimensoesImagem(buf) {
  if (buf.length >= 24 && buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71) {
    return { largura: buf.readUInt32BE(16), altura: buf.readUInt32BE(20) };
  }
  if (buf.length >= 4 && buf[0] === 255 && buf[1] === 216) {
    let off = 2;
    while (off + 9 < buf.length) {
      if (buf[off] !== 255) {
        off++;
        continue;
      }
      const marcador = buf[off + 1];
      if (marcador === void 0) break;
      const ehSOF = marcador >= 192 && marcador <= 207 && marcador !== 196 && marcador !== 200 && marcador !== 204;
      if (ehSOF) {
        return { altura: buf.readUInt16BE(off + 5), largura: buf.readUInt16BE(off + 7) };
      }
      if (marcador === 216 || marcador === 217 || marcador >= 208 && marcador <= 215) {
        off += 2;
      } else {
        off += 2 + buf.readUInt16BE(off + 2);
      }
    }
  }
  return null;
}
function orientacaoFoto(buf) {
  const d = dimensoesImagem(buf);
  return d && d.altura > d.largura ? "vertical" : "horizontal";
}

// ../../packages/core-docs/src/render-pdf.ts
var FONTE = "DocSans";
var FONTE_BOLD = "DocSans-Bold";
var FONTE_ITALIC = "DocSans-Italic";
var TTF_REGULAR = Buffer.from(DEJAVU_SANS, "base64");
var TTF_BOLD = Buffer.from(DEJAVU_SANS_BOLD, "base64");
var TTF_ITALIC = Buffer.from(DEJAVU_SANS_OBLIQUE, "base64");
var MARGEM = { topo: 74, base: 74, lado: 56 };
var COR_TEXTO = "#0F172A";
var COR_APOIO = "#475569";
var COR_BORDA = "#DCE3ED";
var COR_MARCA_DEFAULT = "#064ACB";
var COR_SUP_SUAVE = "#F7F9FC";
var COR_MUTED = "#F1F4F8";
var VERDE = "#159447";
var VERDE_BG = "#EAF8EF";
var VERM = "#DC2626";
var VERM_BG = "#FEECEC";
var AMBAR = "#D98A00";
var AMBAR_BG = "#FFF5DE";
function corValida(hex) {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : COR_MARCA_DEFAULT;
}
function mistura(hex, brancoPct) {
  const canal = (i) => parseInt(hex.slice(i, i + 2), 16);
  const m = (v) => Math.round(v + (255 - v) * brancoPct);
  const h = (v) => m(canal(v)).toString(16).padStart(2, "0");
  return `#${h(1)}${h(3)}${h(5)}`;
}
function renderizarPdf(doc) {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({
      size: "A4",
      margins: { top: MARGEM.topo, bottom: MARGEM.base, left: MARGEM.lado, right: MARGEM.lado },
      bufferPages: true
    });
    const chunks = [];
    pdf.on("data", (c) => chunks.push(c));
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
    pdf.on("error", reject);
    pdf.registerFont(FONTE, TTF_REGULAR);
    pdf.registerFont(FONTE_BOLD, TTF_BOLD);
    pdf.registerFont(FONTE_ITALIC, TTF_ITALIC);
    pdf.font(FONTE);
    const marca = corValida(doc.marca.corPrimaria);
    const largura = pdf.page.width - MARGEM.lado * 2;
    desenharCapa(pdf, doc, marca, largura);
    pdf.addPage();
    for (const secao2 of doc.secoes) {
      if (secao2.blocos.length === 0) continue;
      manterSecaoJunta(pdf, secao2.blocos, largura);
      desenharTituloSecao(pdf, secao2.numero, secao2.titulo, marca, largura);
      for (const bloco of secao2.blocos) renderBloco(pdf, bloco, largura, marca);
      pdf.moveDown(0.7);
    }
    desenharFecho(pdf, doc, largura);
    renderAnexo(pdf, doc.anexoFotos, marca, largura);
    carimbarPaginas(pdf, doc, largura);
    pdf.end();
  });
}
function desenharCapa(pdf, doc, marca, largura) {
  const W = pdf.page.width;
  const H = pdf.page.height;
  const centro = { x: MARGEM.lado, width: largura, align: "center" };
  const nomeTopo = () => {
    pdf.font(FONTE_BOLD).fontSize(20).fillColor(COR_TEXTO);
    pdf.text(doc.marca.nome, MARGEM.lado, 176, { width: largura, align: "center" });
  };
  if (doc.marca.logo) {
    try {
      pdf.image(doc.marca.logo, (W - 150) / 2, 150, { fit: [150, 70], align: "center" });
    } catch {
      if (doc.marca.nome) nomeTopo();
    }
  } else if (doc.marca.nome) {
    nomeTopo();
  }
  pdf.font(FONTE_BOLD).fontSize(26).fillColor(COR_TEXTO);
  pdf.text(doc.titulo.toUpperCase(), centro.x, 300, { width: largura, align: "center" });
  const barW = 72;
  const yBar = pdf.y + 12;
  pdf.rect((W - barW) / 2, yBar, barW, 2).fill(marca);
  pdf.font(FONTE).fontSize(12).fillColor(COR_APOIO);
  pdf.text(doc.capa.subtitulo, MARGEM.lado, yBar + 22, { width: largura, align: "center" });
  const localData = [doc.capa.local, doc.capa.data].filter(Boolean).join(", ");
  if (localData) {
    pdf.font(FONTE).fontSize(11).fillColor(COR_TEXTO);
    pdf.text(localData, MARGEM.lado, H - 150, { width: largura, align: "center" });
  }
}
function desenharTituloSecao(pdf, numero, titulo, marca, largura) {
  garantirEspaco(pdf, 66);
  const rotulo = numero === "" ? titulo : numero.includes(".") ? `${numero} ${titulo}` : `${numero}. ${titulo}`;
  pdf.moveDown(0.6);
  pdf.font(FONTE_BOLD).fontSize(13).fillColor(COR_TEXTO);
  pdf.text(rotulo, MARGEM.lado, pdf.y, { width: largura });
  pdf.moveDown(0.25);
  const yRegua = pdf.y;
  pdf.moveTo(MARGEM.lado, yRegua).lineTo(MARGEM.lado + largura, yRegua).strokeColor(marca).lineWidth(0.75).stroke();
  pdf.moveDown(0.6);
  pdf.font(FONTE).fontSize(10).fillColor(COR_TEXTO);
}
function desenharFecho(pdf, doc, largura) {
  garantirEspaco(pdf, 130);
  pdf.moveDown(2);
  const localData = [doc.fecho.local, doc.fecho.data].filter(Boolean).join(", ");
  if (localData) {
    pdf.font(FONTE).fontSize(10).fillColor(COR_TEXTO);
    pdf.text(localData, MARGEM.lado, pdf.y, { width: largura, align: "center" });
    pdf.moveDown(2.5);
  }
  if (doc.fecho.avaliador) {
    const linhaW = 260;
    const xLinha = MARGEM.lado + (largura - linhaW) / 2;
    const yLinha = pdf.y;
    pdf.moveTo(xLinha, yLinha).lineTo(xLinha + linhaW, yLinha).strokeColor(COR_TEXTO).lineWidth(0.8).stroke();
    pdf.moveDown(0.6);
    pdf.font(FONTE_BOLD).fontSize(11).fillColor(COR_TEXTO);
    pdf.text(doc.fecho.avaliador, MARGEM.lado, pdf.y, { width: largura, align: "center" });
    if (doc.fecho.registro) {
      pdf.font(FONTE).fontSize(9).fillColor(COR_APOIO);
      pdf.text(doc.fecho.registro, MARGEM.lado, pdf.y, { width: largura, align: "center" });
    }
    pdf.font(FONTE).fontSize(9).fillColor(COR_APOIO);
    pdf.text("Respons\xE1vel t\xE9cnico", MARGEM.lado, pdf.y, { width: largura, align: "center" });
  }
}
function carimbarPaginas(pdf, doc, largura) {
  const W = pdf.page.width;
  const H = pdf.page.height;
  const range = pdf.bufferedPageRange();
  const total = range.count;
  const contato = [doc.marca.endereco, doc.marca.site, doc.marca.email].filter(Boolean);
  for (let i = range.start; i < range.start + total; i++) {
    if (i === range.start) continue;
    pdf.switchToPage(i);
    pdf.page.margins.bottom = 0;
    pdf.font(FONTE).fontSize(9).fillColor(COR_APOIO);
    pdf.text(doc.marca.nome, MARGEM.lado, 42, { width: largura, align: "center", lineBreak: false });
    pdf.moveTo(MARGEM.lado, 60).lineTo(W - MARGEM.lado, 60).strokeColor(COR_BORDA).lineWidth(0.5).stroke();
    const yBase = H - 62;
    pdf.moveTo(MARGEM.lado, yBase).lineTo(W - MARGEM.lado, yBase).strokeColor(COR_BORDA).lineWidth(0.5).stroke();
    pdf.font(FONTE).fontSize(7.5).fillColor(COR_APOIO);
    if (doc.marca.tagline) {
      pdf.text(doc.marca.tagline, MARGEM.lado, yBase + 12, {
        width: largura * 0.24,
        align: "left",
        lineBreak: false
      });
    }
    contato.forEach((linha, idx) => {
      pdf.text(linha, MARGEM.lado + largura * 0.26, yBase + 6 + idx * 9, {
        width: largura * 0.48,
        align: "center",
        lineBreak: false
      });
    });
    pdf.text(`P\xE1gina ${i + 1}/${total}`, MARGEM.lado + largura * 0.76, yBase + 12, {
      width: largura * 0.24,
      align: "right",
      lineBreak: false
    });
  }
}
function garantirEspaco(pdf, altura) {
  if (pdf.y + altura > pdf.page.height - MARGEM.base) pdf.addPage();
}
var ALTURA_TITULO = 42;
function manterSecaoJunta(pdf, blocos, largura) {
  const primeiro = blocos[0];
  if (!primeiro) return;
  const hSecao = ALTURA_TITULO + blocos.reduce((s, b) => s + alturaBloco(pdf, b, largura), 0);
  const alturaUtil = pdf.page.height - MARGEM.topo - MARGEM.base;
  const restante = pdf.page.height - MARGEM.base - pdf.y;
  if (hSecao <= restante) return;
  if (hSecao <= alturaUtil) {
    pdf.addPage();
    return;
  }
  if (ALTURA_TITULO + alturaBloco(pdf, primeiro, largura) > restante) pdf.addPage();
}
function alturaBloco(pdf, bloco, largura) {
  if (bloco.tipo === "paragrafo") {
    pdf.font(FONTE).fontSize(10);
    return pdf.heightOfString(bloco.texto, { width: largura, align: "justify" }) + 6;
  }
  if (bloco.tipo === "pares") return bloco.itens.length * 16 + 6;
  if (bloco.tipo === "tabela") {
    return (1 + bloco.linhas.length + (bloco.total ? 1 : 0)) * 22 + 12;
  }
  if (bloco.tipo === "caixaImovel") {
    const pad = 12;
    const wInner = largura - pad * 2;
    pdf.font(FONTE_BOLD).fontSize(12);
    const hT = pdf.heightOfString(bloco.titulo, { width: wInner, align: "center" });
    pdf.font(FONTE).fontSize(9.5);
    const hTx = bloco.texto ? pdf.heightOfString(bloco.texto, { width: wInner, align: "justify" }) : 0;
    return pad + hT + (bloco.texto ? 8 : 0) + hTx + pad + 8;
  }
  if (bloco.tipo === "fatores") {
    const gutter = 16;
    const colW = (largura - gutter) / 2;
    const pad = 10;
    const wInner = colW - pad * 2;
    const medir = (itens) => {
      let h = pad + 12 + 8;
      const lista = itens.length ? itens : ["Nenhum fator informado"];
      pdf.font(FONTE).fontSize(9.5);
      for (const it of lista) h += pdf.heightOfString(it, { width: wInner - 12 }) + 5;
      return h + pad;
    };
    return Math.max(medir(bloco.valorizantes), medir(bloco.depreciantes)) + 8;
  }
  if (bloco.tipo === "destaqueValor") {
    const pad = 16;
    const wInner = largura - pad * 2;
    pdf.font(FONTE_BOLD).fontSize(30);
    const hV = pdf.heightOfString(bloco.valor, { width: wInner, align: "center" });
    pdf.font(FONTE_ITALIC).fontSize(11);
    const hE = bloco.extenso ? pdf.heightOfString(`(${bloco.extenso})`, { width: wInner, align: "center" }) : 0;
    return pad + 14 + hV + 10 + (hE ? hE + 10 : 0) + (bloco.nota ? 26 : 0) + pad + 8;
  }
  if (bloco.tipo === "liquidacao") {
    const pad = 12;
    const wInner = largura - pad * 2;
    pdf.font(FONTE).fontSize(10);
    const hT = pdf.heightOfString(bloco.texto, { width: wInner });
    return pad + hT + 10 + 16 + pad + 8;
  }
  if (bloco.tipo === "badgeGrau") {
    pdf.font(FONTE).fontSize(10);
    const hT = bloco.texto ? pdf.heightOfString(bloco.texto, { width: largura - 14, align: "justify" }) : 0;
    return 20 + (hT ? hT + 10 : 0) + 8;
  }
  return 0;
}
function renderBloco(pdf, bloco, largura, marca) {
  pdf.font(FONTE).fillColor(COR_TEXTO).fontSize(10);
  if (bloco.tipo === "paragrafo") {
    pdf.text(bloco.texto, MARGEM.lado, pdf.y, { width: largura, align: "justify" });
    pdf.moveDown(0.4);
    return;
  }
  if (bloco.tipo === "pares") {
    for (const { chave, valor } of bloco.itens) {
      garantirEspaco(pdf, 16);
      const y = pdf.y;
      pdf.font(FONTE).fontSize(10).fillColor(COR_APOIO).text(`${chave}:`, MARGEM.lado, y, { width: 160 });
      pdf.fillColor(COR_TEXTO).text(valor, MARGEM.lado + 165, y, { width: largura - 165 });
    }
    pdf.moveDown(0.4);
    return;
  }
  if (bloco.tipo === "tabela") {
    renderTabela(pdf, bloco, largura, marca);
    return;
  }
  if (bloco.tipo === "caixaImovel") {
    renderCaixaImovel(pdf, bloco, largura);
    return;
  }
  if (bloco.tipo === "fatores") {
    renderFatores(pdf, bloco, largura);
    return;
  }
  if (bloco.tipo === "destaqueValor") {
    renderDestaqueValor(pdf, bloco, largura, marca);
    return;
  }
  if (bloco.tipo === "liquidacao") {
    renderLiquidacao(pdf, bloco, largura);
    return;
  }
  if (bloco.tipo === "badgeGrau") {
    renderBadgeGrau(pdf, bloco, largura, marca);
    return;
  }
}
function renderTabela(pdf, bloco, largura, marca) {
  const nc = bloco.cabecalho.length;
  const props = nc === 3 ? [0.5, 0.28, 0.22] : Array.from({ length: nc }, () => 1 / nc);
  const alinha = (i) => bloco.alinhamento?.[i] === "direita" ? "right" : "left";
  const alturaLinha = 22;
  const totalLinhas = 1 + bloco.linhas.length + (bloco.total ? 1 : 0);
  garantirEspaco(pdf, totalLinhas * alturaLinha + 4);
  const linha = (celulas, opts) => {
    garantirEspaco(pdf, alturaLinha);
    const y = pdf.y;
    if (opts.fundo) pdf.rect(MARGEM.lado, y, largura, alturaLinha).fill(opts.fundo);
    let x = MARGEM.lado;
    celulas.forEach((c, i) => {
      const w = largura * (props[i] ?? 1 / nc);
      pdf.font(opts.negrito ? FONTE_BOLD : FONTE).fontSize(opts.tamanho).fillColor(opts.cor).text(opts.caixaAlta ? c.toUpperCase() : c, x + 6, y + 7, {
        width: w - 12,
        align: alinha(i),
        lineBreak: false
      });
      x += w;
    });
    pdf.moveTo(MARGEM.lado, y + alturaLinha).lineTo(MARGEM.lado + largura, y + alturaLinha).strokeColor(COR_BORDA).lineWidth(0.5).stroke();
    pdf.y = y + alturaLinha;
  };
  linha(bloco.cabecalho, { fundo: COR_MUTED, negrito: true, cor: COR_TEXTO, tamanho: 9, caixaAlta: true });
  for (const l of bloco.linhas) linha(l, { negrito: false, cor: COR_APOIO, tamanho: 9.5 });
  if (bloco.total)
    linha(bloco.total, { fundo: mistura(marca, 0.9), negrito: true, cor: marca, tamanho: 9.5, caixaAlta: true });
  pdf.moveDown(0.6);
}
function renderCaixaImovel(pdf, bloco, largura) {
  const pad = 12;
  const wInner = largura - pad * 2;
  pdf.font(FONTE_BOLD).fontSize(12);
  const hTitulo = pdf.heightOfString(bloco.titulo, { width: wInner, align: "center" });
  pdf.font(FONTE).fontSize(9.5);
  const hTexto = bloco.texto ? pdf.heightOfString(bloco.texto, { width: wInner, align: "justify" }) : 0;
  const gap = bloco.texto ? 8 : 0;
  const boxH = pad + hTitulo + gap + hTexto + pad;
  garantirEspaco(pdf, boxH);
  const y = pdf.y;
  pdf.roundedRect(MARGEM.lado, y, largura, boxH, 6).fillAndStroke(COR_SUP_SUAVE, COR_BORDA);
  pdf.font(FONTE_BOLD).fontSize(12).fillColor(COR_TEXTO).text(bloco.titulo, MARGEM.lado + pad, y + pad, { width: wInner, align: "center" });
  if (bloco.texto)
    pdf.font(FONTE).fontSize(9.5).fillColor(COR_APOIO).text(bloco.texto, MARGEM.lado + pad, y + pad + hTitulo + gap, { width: wInner, align: "justify" });
  pdf.y = y + boxH;
  pdf.moveDown(0.6);
}
function renderFatores(pdf, bloco, largura) {
  const gutter = 16;
  const colW = (largura - gutter) / 2;
  const pad = 10;
  const wInner = colW - pad * 2;
  const medir = (itens) => {
    let h = pad + 12 + 8;
    const lista = itens.length ? itens : ["Nenhum fator informado"];
    pdf.font(FONTE).fontSize(9.5);
    for (const it of lista) h += pdf.heightOfString(it, { width: wInner - 12 }) + 5;
    return h + pad;
  };
  const boxH = Math.max(medir(bloco.valorizantes), medir(bloco.depreciantes));
  garantirEspaco(pdf, boxH);
  const y = pdf.y;
  const box = (x, titulo, itens, cor, fundo) => {
    pdf.roundedRect(x, y, colW, boxH, 6).fillAndStroke(fundo, mistura(cor, 0.55));
    pdf.font(FONTE_BOLD).fontSize(8.5).fillColor(cor).text(titulo, x + pad, y + pad, { width: wInner, characterSpacing: 0.4 });
    const yU = y + pad + 12;
    pdf.moveTo(x + pad, yU).lineTo(x + colW - pad, yU).strokeColor(cor).lineWidth(0.8).stroke();
    let yy = yU + 8;
    if (itens.length === 0) {
      pdf.font(FONTE).fontSize(9.5).fillColor(COR_APOIO).text("Nenhum fator informado", x + pad, yy, { width: wInner });
    } else {
      for (const it of itens) {
        pdf.circle(x + pad + 2, yy + 4.5, 1.4).fill(cor);
        pdf.font(FONTE).fontSize(9.5).fillColor(COR_TEXTO).text(it, x + pad + 10, yy, { width: wInner - 12 });
        yy = pdf.y + 5;
      }
    }
  };
  box(MARGEM.lado, "FATORES VALORIZANTES", bloco.valorizantes, VERDE, VERDE_BG);
  box(MARGEM.lado + colW + gutter, "FATORES DEPRECIANTES", bloco.depreciantes, VERM, VERM_BG);
  pdf.y = y + boxH;
  pdf.moveDown(0.6);
}
function renderDestaqueValor(pdf, bloco, largura, marca) {
  const W = pdf.page.width;
  const pad = 16;
  const wInner = largura - pad * 2;
  pdf.font(FONTE_BOLD).fontSize(30);
  const hValor = pdf.heightOfString(bloco.valor, { width: wInner, align: "center" });
  pdf.font(FONTE_ITALIC).fontSize(11);
  const hExt = bloco.extenso ? pdf.heightOfString(`(${bloco.extenso})`, { width: wInner, align: "center" }) : 0;
  const boxH = pad + 14 + hValor + 10 + (hExt ? hExt + 10 : 0) + (bloco.nota ? 26 : 0) + pad;
  garantirEspaco(pdf, boxH);
  const y = pdf.y;
  pdf.roundedRect(MARGEM.lado, y, largura, boxH, 8).fillAndStroke(COR_SUP_SUAVE, COR_BORDA);
  pdf.font(FONTE_BOLD).fontSize(9).fillColor(COR_APOIO).text(bloco.rotulo.toUpperCase(), MARGEM.lado + pad, y + pad, { width: wInner, align: "center", characterSpacing: 1 });
  pdf.moveDown(0.5);
  pdf.font(FONTE_BOLD).fontSize(30).fillColor(COR_TEXTO).text(bloco.valor, MARGEM.lado + pad, pdf.y, { width: wInner, align: "center" });
  const yU = pdf.y + 3;
  pdf.rect((W - 90) / 2, yU, 90, 2).fill(marca);
  pdf.y = yU + 10;
  if (bloco.extenso) {
    pdf.font(FONTE_ITALIC).fontSize(11).fillColor(COR_APOIO).text(`(${bloco.extenso})`, MARGEM.lado + pad, pdf.y, { width: wInner, align: "center" });
    pdf.moveDown(0.4);
  }
  if (bloco.nota) {
    pdf.font(FONTE).fontSize(9);
    const pillW = pdf.widthOfString(bloco.nota) + 24;
    const pillX = (W - pillW) / 2;
    const pillY = pdf.y;
    pdf.roundedRect(pillX, pillY, pillW, 18, 9).fill(mistura(marca, 0.88));
    pdf.fillColor(marca).text(bloco.nota, pillX, pillY + 5, { width: pillW, align: "center" });
  }
  pdf.y = y + boxH;
  pdf.moveDown(0.6);
}
function renderLiquidacao(pdf, bloco, largura) {
  const pad = 12;
  const wInner = largura - pad * 2;
  pdf.font(FONTE).fontSize(10);
  const hTexto = pdf.heightOfString(bloco.texto, { width: wInner });
  const boxH = pad + hTexto + 10 + 16 + pad;
  garantirEspaco(pdf, boxH);
  const y = pdf.y;
  pdf.roundedRect(MARGEM.lado, y, largura, boxH, 6).fillAndStroke(COR_SUP_SUAVE, COR_BORDA);
  pdf.font(FONTE).fontSize(10).fillColor(COR_TEXTO).text(bloco.texto, MARGEM.lado + pad, y + pad, { width: wInner });
  pdf.font(FONTE_BOLD).fontSize(13).fillColor(COR_TEXTO).text(bloco.valor, MARGEM.lado + pad, pdf.y + 8, { continued: Boolean(bloco.extenso) });
  if (bloco.extenso) pdf.font(FONTE).fontSize(10).fillColor(COR_APOIO).text(`   (${bloco.extenso})`);
  pdf.y = y + boxH;
  pdf.moveDown(0.6);
}
function renderBadgeGrau(pdf, bloco, largura, marca) {
  const [cor, fundo] = bloco.nivel === 3 ? [VERDE, VERDE_BG] : bloco.nivel === 2 ? [AMBAR, AMBAR_BG] : bloco.nivel === 1 ? [VERM, VERM_BG] : [COR_APOIO, COR_MUTED];
  const rotulo = `Grau de Fundamenta\xE7\xE3o: ${bloco.rotulo}`;
  pdf.font(FONTE_BOLD).fontSize(10);
  const pillW = pdf.widthOfString(rotulo) + 24;
  pdf.font(FONTE).fontSize(10);
  const hTexto = bloco.texto ? pdf.heightOfString(bloco.texto, { width: largura - 14, align: "justify" }) : 0;
  garantirEspaco(pdf, 20 + (hTexto ? hTexto + 10 : 0));
  const y = pdf.y;
  pdf.roundedRect(MARGEM.lado, y, pillW, 20, 10).fill(fundo);
  pdf.font(FONTE_BOLD).fontSize(10).fillColor(cor).text(rotulo, MARGEM.lado, y + 6, { width: pillW, align: "center" });
  pdf.y = y + 20 + 10;
  if (bloco.texto) {
    const yT = pdf.y;
    pdf.rect(MARGEM.lado, yT, 2.5, hTexto).fill(mistura(marca, 0.35));
    pdf.font(FONTE).fontSize(10).fillColor(COR_TEXTO).text(bloco.texto, MARGEM.lado + 12, yT, { width: largura - 14, align: "justify" });
  }
  pdf.moveDown(0.6);
}
function renderAnexo(pdf, fotos, marca, largura) {
  if (fotos.length === 0) return;
  const verticais = fotos.filter((f) => orientacaoFoto(f.dados) === "vertical");
  const horizontais = fotos.filter((f) => orientacaoFoto(f.dados) === "horizontal");
  pdf.addPage();
  if (verticais.length > 0)
    renderGrupoFotos(pdf, "Anexo Fotogr\xE1fico \u2013 Verticais", verticais, "vertical", marca, largura);
  if (horizontais.length > 0)
    renderGrupoFotos(pdf, "Anexo Fotogr\xE1fico \u2013 Horizontais", horizontais, "horizontal", marca, largura);
}
function renderGrupoFotos(pdf, titulo, fotos, orientacao, marca, largura) {
  desenharTituloSecao(pdf, "", titulo, marca, largura);
  const colunas = 3;
  const gutter = 12;
  const colW = (largura - gutter * (colunas - 1)) / colunas;
  const boxH = orientacao === "vertical" ? colW * 1.33 : colW * 0.7;
  for (let i = 0; i < fotos.length; i += colunas) {
    const linha = fotos.slice(i, i + colunas);
    pdf.font(FONTE).fontSize(8);
    const legH = linha.reduce(
      (m, f) => f.legenda ? Math.max(m, pdf.heightOfString(f.legenda, { width: colW, align: "center" })) : m,
      0
    );
    const rowH = boxH + (legH ? legH + 4 : 0) + 12;
    garantirEspaco(pdf, rowH);
    const y = pdf.y;
    linha.forEach((f, c) => {
      const x = MARGEM.lado + c * (colW + gutter);
      pdf.save();
      pdf.roundedRect(x, y, colW, boxH, 6).clip();
      try {
        pdf.image(f.dados, x, y, { cover: [colW, boxH], align: "center", valign: "center" });
      } catch {
      }
      pdf.restore();
      pdf.roundedRect(x, y, colW, boxH, 6).lineWidth(0.75).stroke(COR_BORDA);
      if (f.legenda) {
        pdf.font(FONTE).fontSize(8).fillColor(COR_APOIO).text(f.legenda, x, y + boxH + 4, { width: colW, align: "center" });
      }
    });
    pdf.y = y + rowH;
  }
  pdf.moveDown(0.4);
}

// ../../packages/core-docs/src/render-docx.ts
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeightRule,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType
} from "docx";
var COR_TEXTO2 = "0F172A";
var COR_APOIO2 = "475569";
var COR_BORDA2 = "DCE3ED";
var COR_SUP_SUAVE2 = "F7F9FC";
var COR_MUTED2 = "F1F4F8";
var VERDE2 = "159447";
var VERDE_BG2 = "EAF8EF";
var VERM2 = "DC2626";
var VERM_BG2 = "FEECEC";
var AMBAR2 = "D98A00";
var AMBAR_BG2 = "FFF5DE";
function corHex(hex) {
  const limpo = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : "064ACB";
  return limpo.toUpperCase();
}
function misturaDocx(hex, brancoPct) {
  const canal = (i) => parseInt(hex.slice(i, i + 2), 16);
  const m = (v) => Math.round(v + (255 - v) * brancoPct);
  const h = (v) => m(canal(v)).toString(16).padStart(2, "0");
  return `${h(0)}${h(2)}${h(4)}`.toUpperCase();
}
function tipoImagem(buf) {
  if (buf.length >= 3 && buf[0] === 255 && buf[1] === 216 && buf[2] === 255) return "jpg";
  return "png";
}
function celulaSemBorda(children, width, align) {
  const semBorda = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  return new TableCell({
    width: { size: width, type: WidthType.PERCENTAGE },
    verticalAlign: VerticalAlign.CENTER,
    borders: { top: semBorda, bottom: semBorda, left: semBorda, right: semBorda },
    children: children.length ? children : [new Paragraph({ alignment: align, children: [] })]
  });
}
var SEM_BORDA = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
var BORDA_CAIXA = {
  top: { style: BorderStyle.SINGLE, size: 2, color: COR_BORDA2 },
  bottom: { style: BorderStyle.SINGLE, size: 2, color: COR_BORDA2 },
  left: { style: BorderStyle.SINGLE, size: 2, color: COR_BORDA2 },
  right: { style: BorderStyle.SINGLE, size: 2, color: COR_BORDA2 },
  insideHorizontal: SEM_BORDA,
  insideVertical: SEM_BORDA
};
var BORDAS_ZERO = {
  top: SEM_BORDA,
  bottom: SEM_BORDA,
  left: SEM_BORDA,
  right: SEM_BORDA,
  insideHorizontal: SEM_BORDA,
  insideVertical: SEM_BORDA
};
function espacador() {
  return new Paragraph({ text: "", spacing: { after: 120 } });
}
function caixaEmoldurada(children, fundo) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: BORDA_CAIXA,
    rows: [
      new TableRow({
        cantSplit: true,
        // box nao parte entre paginas (item 4)
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: "auto", fill: fundo },
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
            children
          })
        ]
      })
    ]
  });
}
function blocoParaParagrafos(bloco, cor) {
  if (bloco.tipo === "paragrafo") {
    return [
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        children: [new TextRun(bloco.texto)],
        spacing: { after: 120 }
      })
    ];
  }
  if (bloco.tipo === "pares") {
    return bloco.itens.map(
      (p) => new Paragraph({
        children: [
          new TextRun({ text: `${p.chave}: `, bold: true, color: COR_APOIO2 }),
          new TextRun({ text: p.valor, color: COR_TEXTO2 })
        ],
        spacing: { after: 40 }
      })
    );
  }
  if (bloco.tipo === "tabela") {
    const alinhar = (i) => bloco.alinhamento?.[i] === "direita" ? AlignmentType.RIGHT : AlignmentType.LEFT;
    const cel = (txt, i, opts) => new TableCell({
      shading: opts.fundo ? { type: ShadingType.CLEAR, color: "auto", fill: opts.fundo } : void 0,
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      children: [
        new Paragraph({
          alignment: alinhar(i),
          children: [
            new TextRun({ text: opts.caixaAlta ? txt.toUpperCase() : txt, bold: opts.negrito, color: opts.cor })
          ]
        })
      ]
    });
    const linhaTab = (celulas, opts) => new TableRow({ children: celulas.map((c, i) => cel(c, i, opts)) });
    const rows = [
      linhaTab(bloco.cabecalho, { negrito: true, cor: COR_TEXTO2, fundo: COR_MUTED2, caixaAlta: true }),
      ...bloco.linhas.map((l) => linhaTab(l, { negrito: false, cor: COR_APOIO2 }))
    ];
    if (bloco.total)
      rows.push(
        linhaTab(bloco.total, { negrito: true, cor, fundo: misturaDocx(cor, 0.9), caixaAlta: true })
      );
    const colunas = bloco.cabecalho.length === 3 ? [4680, 2620, 2060] : void 0;
    return [
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, columnWidths: colunas, rows }),
      espacador()
    ];
  }
  if (bloco.tipo === "caixaImovel") {
    const dentro = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: bloco.titulo, bold: true, color: COR_TEXTO2, size: 24 })]
      })
    ];
    if (bloco.texto)
      dentro.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { before: 80 },
          children: [new TextRun({ text: bloco.texto, color: COR_APOIO2, size: 19 })]
        })
      );
    return [caixaEmoldurada(dentro, COR_SUP_SUAVE2), espacador()];
  }
  if (bloco.tipo === "fatores") {
    const boxCell = (titulo, itens, corBox, fundo) => new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      shading: { type: ShadingType.CLEAR, color: "auto", fill: fundo },
      margins: { top: 120, bottom: 120, left: 140, right: 140 },
      borders: BORDAS_ZERO,
      children: [
        new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: corBox, space: 2 } },
          spacing: { after: 80 },
          children: [new TextRun({ text: titulo, bold: true, color: corBox, size: 17 })]
        }),
        ...itens.length ? itens.map(
          (it) => new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: "\u2022  ", color: corBox }),
              new TextRun({ text: it, color: COR_TEXTO2, size: 19 })
            ]
          })
        ) : (
          // Estado vazio: sem marcador, texto em cinza.
          [
            new Paragraph({
              children: [new TextRun({ text: "Nenhum fator informado", color: COR_APOIO2, size: 19 })]
            })
          ]
        )
      ]
    });
    return [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: BORDAS_ZERO,
        columnWidths: [4680, 4680],
        rows: [
          new TableRow({
            cantSplit: true,
            // os dois boxes nao partem entre paginas (item 4)
            children: [
              boxCell("FATORES VALORIZANTES", bloco.valorizantes, VERDE2, VERDE_BG2),
              boxCell("FATORES DEPRECIANTES", bloco.depreciantes, VERM2, VERM_BG2)
            ]
          })
        ]
      }),
      espacador()
    ];
  }
  if (bloco.tipo === "destaqueValor") {
    const dentro = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: bloco.rotulo.toUpperCase(), color: COR_APOIO2, size: 18, bold: true })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 60 },
        children: [new TextRun({ text: bloco.valor, bold: true, color: COR_TEXTO2, size: 56 })]
      })
    ];
    if (bloco.extenso)
      dentro.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: `(${bloco.extenso})`, italics: true, color: COR_APOIO2, size: 22 })]
        })
      );
    if (bloco.nota)
      dentro.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120 },
          shading: { type: ShadingType.CLEAR, color: "auto", fill: misturaDocx(cor, 0.88) },
          children: [new TextRun({ text: bloco.nota, color: cor, size: 18 })]
        })
      );
    return [caixaEmoldurada(dentro, COR_SUP_SUAVE2), espacador()];
  }
  if (bloco.tipo === "liquidacao") {
    const valorRun = [new TextRun({ text: bloco.valor, bold: true, color: COR_TEXTO2, size: 26 })];
    if (bloco.extenso)
      valorRun.push(new TextRun({ text: `   (${bloco.extenso})`, color: COR_APOIO2, size: 20 }));
    return [
      caixaEmoldurada(
        [
          new Paragraph({ children: [new TextRun({ text: bloco.texto, color: COR_TEXTO2, size: 20 })] }),
          new Paragraph({ spacing: { before: 80 }, children: valorRun })
        ],
        COR_SUP_SUAVE2
      ),
      espacador()
    ];
  }
  if (bloco.tipo === "badgeGrau") {
    const [corBadge, fundo] = bloco.nivel === 3 ? [VERDE2, VERDE_BG2] : bloco.nivel === 2 ? [AMBAR2, AMBAR_BG2] : bloco.nivel === 1 ? [VERM2, VERM_BG2] : [COR_APOIO2, COR_MUTED2];
    const saida = [
      new Paragraph({
        shading: { type: ShadingType.CLEAR, color: "auto", fill: fundo },
        spacing: { after: 120 },
        children: [
          new TextRun({ text: `Grau de Fundamenta\xE7\xE3o: ${bloco.rotulo}`, bold: true, color: corBadge, size: 20 })
        ]
      })
    ];
    if (bloco.texto)
      saida.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          border: { left: { style: BorderStyle.SINGLE, size: 18, color: misturaDocx(cor, 0.3), space: 12 } },
          children: [new TextRun({ text: bloco.texto, color: COR_TEXTO2 })],
          spacing: { after: 120 }
        })
      );
    return saida;
  }
  return [];
}
function tamanhoImagemDocx(buf) {
  const d = dimensoesImagem(buf);
  if (!d || d.largura === 0 || d.altura === 0) return { width: 150, height: 150 };
  const asp = d.altura / d.largura;
  if (asp > 1) {
    const h = 200;
    return { width: Math.round(h / asp), height: h };
  }
  const w = 180;
  return { width: w, height: Math.round(w * asp) };
}
function grupoAnexoDocx(titulo, fotos, cor) {
  const heading = new Paragraph({
    spacing: { before: 280, after: 120 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: cor, space: 4 } },
    keepNext: true,
    children: [new TextRun({ text: titulo, bold: true, color: COR_TEXTO2, size: 27 })]
  });
  const celula = (f) => {
    const tam = tamanhoImagemDocx(f.dados);
    const filhos = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ImageRun({ data: f.dados, type: tipoImagem(f.dados), transformation: tam })
        ]
      })
    ];
    if (f.legenda)
      filhos.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [new TextRun({ text: f.legenda, size: 16, color: COR_APOIO2 })]
        })
      );
    return new TableCell({
      width: { size: 33.33, type: WidthType.PERCENTAGE },
      borders: BORDAS_ZERO,
      margins: { top: 60, bottom: 60, left: 60, right: 60 },
      children: filhos
    });
  };
  const linhas = [];
  for (let i = 0; i < fotos.length; i += 3) {
    const grupo = fotos.slice(i, i + 3);
    while (grupo.length < 3) grupo.push({ dados: Buffer.alloc(0), legenda: null });
    linhas.push(
      new TableRow({
        cantSplit: true,
        children: grupo.map(
          (f) => f.dados.length === 0 ? new TableCell({ width: { size: 33.33, type: WidthType.PERCENTAGE }, borders: BORDAS_ZERO, children: [new Paragraph({ text: "" })] }) : celula(f)
        )
      })
    );
  }
  return [
    heading,
    new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: BORDAS_ZERO, rows: linhas }),
    espacador()
  ];
}
function anexoDocx(fotos, cor) {
  if (fotos.length === 0) return [];
  const verticais = fotos.filter((f) => orientacaoFoto(f.dados) === "vertical");
  const horizontais = fotos.filter((f) => orientacaoFoto(f.dados) === "horizontal");
  const saida = [];
  if (verticais.length > 0) saida.push(...grupoAnexoDocx("Anexo Fotogr\xE1fico \u2013 Verticais", verticais, cor));
  if (horizontais.length > 0)
    saida.push(...grupoAnexoDocx("Anexo Fotogr\xE1fico \u2013 Horizontais", horizontais, cor));
  return saida;
}
function paginaCapa(doc, cor) {
  const filhos = [];
  if (doc.marca.logo) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 2400, after: 200 },
        children: [
          new ImageRun({
            data: doc.marca.logo,
            type: tipoImagem(doc.marca.logo),
            transformation: { width: 150, height: 70 }
          })
        ]
      })
    );
  } else if (doc.marca.nome) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 2600, after: 200 },
        children: [new TextRun({ text: doc.marca.nome, bold: true, size: 40, color: COR_TEXTO2 })]
      })
    );
  } else {
    filhos.push(new Paragraph({ text: "", spacing: { before: 2600 } }));
  }
  filhos.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 400, after: 160 },
      children: [new TextRun({ text: doc.titulo.toUpperCase(), bold: true, size: 52, color: COR_TEXTO2 })]
    })
  );
  filhos.push(
    new Table({
      alignment: AlignmentType.CENTER,
      width: { size: 1440, type: WidthType.DXA },
      borders: {
        top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }
      },
      rows: [
        new TableRow({
          height: { value: 40, rule: HeightRule.EXACT },
          children: [
            new TableCell({
              shading: { type: ShadingType.CLEAR, color: "auto", fill: cor },
              children: [new Paragraph({ text: "" })]
            })
          ]
        })
      ]
    })
  );
  for (const linha of doc.capa.subtitulo.split("\n")) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120 },
        children: [new TextRun({ text: linha, size: 24, color: COR_APOIO2 })]
      })
    );
  }
  const localData = [doc.capa.local, doc.capa.data].filter(Boolean).join(", ");
  if (localData) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 5200 },
        children: [new TextRun({ text: localData, size: 22, color: COR_TEXTO2 })]
      })
    );
  }
  return filhos;
}
function fecho(doc) {
  const filhos = [];
  const localData = [doc.fecho.local, doc.fecho.data].filter(Boolean).join(", ");
  if (localData) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 600, after: 400 },
        children: [new TextRun({ text: localData, color: COR_TEXTO2 })]
      })
    );
  }
  if (!doc.fecho.avaliador) return filhos;
  const invisivel = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  filhos.push(
    new Table({
      alignment: AlignmentType.CENTER,
      width: { size: 3600, type: WidthType.DXA },
      borders: {
        top: invisivel,
        bottom: invisivel,
        left: invisivel,
        right: invisivel,
        insideHorizontal: invisivel,
        insideVertical: invisivel
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 6, color: COR_TEXTO2 },
                bottom: invisivel,
                left: invisivel,
                right: invisivel
              },
              children: [new Paragraph({ text: "" })]
            })
          ]
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80 },
      children: [new TextRun({ text: doc.fecho.avaliador, bold: true, color: COR_TEXTO2 })]
    })
  );
  if (doc.fecho.registro) {
    filhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: doc.fecho.registro, size: 18, color: COR_APOIO2 })]
      })
    );
  }
  filhos.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: "Respons\xE1vel t\xE9cnico", size: 18, color: COR_APOIO2 })]
    })
  );
  return filhos;
}
async function renderizarDocx(doc) {
  const cor = corHex(doc.marca.corPrimaria);
  const corpo = [];
  for (const secao2 of doc.secoes) {
    if (secao2.blocos.length === 0) continue;
    const rotulo = secao2.numero.includes(".") ? `${secao2.numero} ${secao2.titulo}` : `${secao2.numero}. ${secao2.titulo}`;
    corpo.push(
      new Paragraph({
        spacing: { before: 280, after: 120 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: cor, space: 4 } },
        keepNext: true,
        // nao separa o titulo do bloco seguinte (item 3)
        children: [new TextRun({ text: rotulo, bold: true, color: COR_TEXTO2, size: 27 })]
      })
    );
    for (const bloco of secao2.blocos) {
      for (const p of blocoParaParagrafos(bloco, cor)) corpo.push(p);
    }
  }
  for (const p of fecho(doc)) corpo.push(p);
  for (const p of anexoDocx(doc.anexoFotos, cor)) corpo.push(p);
  const cabecalho = new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: COR_BORDA2, space: 4 } },
        children: [new TextRun({ text: doc.marca.nome, size: 16, color: COR_APOIO2 })]
      })
    ]
  });
  const contato = [doc.marca.endereco, doc.marca.site, doc.marca.email].filter(Boolean).map(
    (linha) => new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: linha, size: 14, color: COR_APOIO2 })]
    })
  );
  const rodape = new Footer({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 4, color: COR_BORDA2 },
          bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }
        },
        rows: [
          new TableRow({
            children: [
              celulaSemBorda(
                doc.marca.tagline ? [
                  new Paragraph({
                    children: [new TextRun({ text: doc.marca.tagline, size: 14, color: COR_APOIO2 })]
                  })
                ] : [],
                24,
                AlignmentType.LEFT
              ),
              celulaSemBorda(contato, 52, AlignmentType.CENTER),
              celulaSemBorda(
                [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({ text: "P\xE1gina ", size: 14, color: COR_APOIO2 }),
                      new TextRun({ children: [PageNumber.CURRENT], size: 14, color: COR_APOIO2 }),
                      new TextRun({ text: "/", size: 14, color: COR_APOIO2 }),
                      new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 14, color: COR_APOIO2 })
                    ]
                  })
                ],
                24,
                AlignmentType.RIGHT
              )
            ]
          })
        ]
      })
    ]
  });
  const margem = { top: 1480, bottom: 1480, left: 1120, right: 1120, header: 720, footer: 560 };
  const documento = new Document({
    sections: [
      // Capa: sem cabecalho/rodape.
      {
        properties: { page: { margin: margem } },
        children: paginaCapa(doc, cor)
      },
      // Corpo: cabecalho e rodape proprios.
      {
        properties: { page: { margin: margem } },
        headers: { default: cabecalho },
        footers: { default: rodape },
        children: corpo
      }
    ]
  });
  return Packer.toBuffer(documento);
}

// src/documento.ts
function proximaVersaoDocumento(anexos) {
  const versoes = anexos.map(
    (a) => a.metadados && typeof a.metadados === "object" ? a.metadados.versao : void 0
  ).filter((v) => typeof v === "number" && Number.isFinite(v));
  return versoes.length === 0 ? 1 : Math.max(...versoes) + 1;
}
function caminhoDocumento(organizacaoId, avaliacaoId, versao, ext) {
  return `${organizacaoId}/${avaliacaoId}/documento-v${versao}.${ext}`;
}
function montarDadosAvaliacao(avaliacao, secoes, fotos, marca) {
  const mapa = {};
  for (const s of secoes) mapa[s.codigo_secao] = s.conteudo ?? {};
  return { ...avaliacao, secoes: mapa, fotos, marca };
}

// src/app.ts
var BUCKET_AVALIACOES = "avaliacoes";
var COLUNAS_AVALIACAO = "numero, finalidade, metodologia, data_vistoria, data_referencia, data_conclusao, valor_total, valor_terreno, valor_benfeitorias, valor_locacao_sugerido, valor_liquidacao_forcada, campo_arbitrio_pct, grau_fundamentacao, organizacao_id, bloqueada_em";
function origensPermitidas() {
  return (process.env.CORS_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}
var app = new Hono();
app.use(
  "*",
  cors({
    origin: (origin) => origensPermitidas().includes(origin) ? origin : null,
    allowHeaders: ["Authorization", "Content-Type"],
    allowMethods: ["GET", "POST", "OPTIONS"]
  })
);
app.get("/health", (c) => c.json({ ok: true }));
var DIAGNOSTICO_FIXTURE = {
  numero: "DIAGNOSTICO",
  finalidade: "diagn\xF3stico de embutimento de fonte no bundle da Vercel.",
  metodologia: "M\xE9todo comparativo direto de dados de mercado.",
  data_vistoria: "2026-05-14",
  data_referencia: "2026-05-14",
  data_conclusao: "2026-05-14",
  valor_total: 25e5,
  valor_terreno: null,
  valor_benfeitorias: null,
  valor_locacao_sugerido: null,
  valor_liquidacao_forcada: 25e5,
  campo_arbitrio_pct: 10,
  grau_fundamentacao: 3,
  fotos: [],
  secoes: {
    solicitante: { nome: "Diagn\xF3stico de Fonte", cpf: "000.000.000-00", profissao: "Engenheiro" },
    do_imovel: {
      tipo: "Casa",
      area_terreno: "400",
      area_construida: "400",
      descricao: "Verifica\xE7\xE3o de glifos latinos e s\xEDmbolos: \xE1 \xE0 \xE2 \xE3 \xE7 \xE9 \xEA \xED \xF3 \xF4 \xF5 \xFA \xFC, \xBA \xAA \xB1, 400 m\xB2."
    },
    justificativa: { grau_fundamentacao: "Forte", detalhada: "Verifica\xE7\xE3o in loco e amostragem de mercado." }
  },
  marca: {
    nome: "Diagn\xF3stico",
    corPrimaria: "#064ACB",
    logo: null,
    tagline: "",
    endereco: "",
    site: "",
    email: ""
  }
};
app.get("/diagnostico/documento", async (c) => {
  const modelo = montarDocumentoAvaliacao(DIAGNOSTICO_FIXTURE);
  const pdf = await renderizarPdf(modelo);
  return c.body(new Uint8Array(pdf), 200, {
    "Content-Type": "application/pdf",
    "Content-Disposition": 'inline; filename="diagnostico.pdf"'
  });
});
app.get("/me", async (c) => {
  const authorization = c.req.header("Authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : void 0;
  if (!token) return c.json({ error: "Sem token." }, 401);
  const supabase = createClient(process.env.SUPABASE_URL ?? "", process.env.SUPABASE_ANON_KEY ?? "", {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return c.json({ error: "Token invalido." }, 401);
  const { data: perfil, error } = await supabase.from("perfis").select("id, nome_completo, email").eq("id", userData.user.id).maybeSingle();
  if (error) return c.json({ error: "Falha ao ler o perfil." }, 500);
  return c.json({ perfil });
});
var SolicitanteSchema = z.object({
  nome: z.string().min(1),
  cpf: z.string().min(1),
  rg: z.string().optional(),
  estado_civil: z.string().optional(),
  nacionalidade: z.string().optional(),
  profissao: z.string().optional()
});
app.post("/avaliacoes/:id/solicitante", async (c) => {
  const authorization = c.req.header("Authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : void 0;
  if (!token) return c.json({ error: "Sem token." }, 401);
  const supabase = createClient(process.env.SUPABASE_URL ?? "", process.env.SUPABASE_ANON_KEY ?? "", {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return c.json({ error: "Token invalido." }, 401);
  let body;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "JSON invalido." }, 400);
  }
  const parsed = SolicitanteSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Payload invalido." }, 400);
  const { data, error } = await supabase.rpc("salvar_solicitante", {
    p_avaliacao_id: c.req.param("id"),
    p_pessoa: parsed.data
  });
  if (error) return c.json({ error: error.message }, 400);
  return c.json({ pessoa_id: data });
});
app.post("/avaliacoes/:id/documento", async (c) => {
  const authorization = c.req.header("Authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : void 0;
  if (!token) return c.json({ error: "Sem token." }, 401);
  const supabase = createClient(process.env.SUPABASE_URL ?? "", process.env.SUPABASE_ANON_KEY ?? "", {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return c.json({ error: "Token invalido." }, 401);
  const avaliacaoId = c.req.param("id");
  const { data: aval, error: avalErr } = await supabase.from("avaliacoes").select(COLUNAS_AVALIACAO).eq("id", avaliacaoId).maybeSingle();
  if (avalErr) return c.json({ error: "Falha ao ler a avaliacao." }, 500);
  if (!aval) return c.json({ error: "Avaliacao inexistente." }, 404);
  const cab = aval;
  if (!cab.bloqueada_em) {
    return c.json({ error: "Avaliacao nao concluida: finalize antes de gerar o documento." }, 422);
  }
  const { data: secoesData, error: secErr } = await supabase.from("avaliacao_secoes").select("codigo_secao, conteudo").eq("avaliacao_id", avaliacaoId).is("excluido_em", null);
  if (secErr) return c.json({ error: "Falha ao ler as secoes." }, 500);
  const secoes = secoesData ?? [];
  const { data: fotosMeta } = await supabase.from("avaliacao_anexos").select("caminho_storage, legenda").eq("avaliacao_id", avaliacaoId).eq("tipo", "foto").eq("codigo_secao", "do_imovel").is("excluido_em", null).order("ordem", { ascending: true });
  const fotos = [];
  for (const f of fotosMeta ?? []) {
    const { data: blob } = await supabase.storage.from(BUCKET_AVALIACOES).download(f.caminho_storage);
    if (blob) fotos.push({ dados: Buffer.from(await blob.arrayBuffer()), legenda: f.legenda });
  }
  const { data: org } = await supabase.from("organizacoes").select("nome_fantasia, razao_social, cor_primaria, logo_url, email_contato, dominio_proprio").eq("id", cab.organizacao_id).maybeSingle();
  const o = org;
  const { data: end } = await supabase.from("enderecos").select("logradouro, numero, bairro, cidade, uf, cep").eq("organizacao_id", cab.organizacao_id).is("excluido_em", null).order("criado_em", { ascending: true }).limit(1).maybeSingle();
  const e = end;
  const enderecoLinha = e ? [
    e.logradouro,
    e.numero,
    e.bairro,
    [e.cidade, e.uf].filter(Boolean).join("/"),
    e.cep
  ].filter(Boolean).join(", ") : "";
  let logo = null;
  const logoUrl = o?.logo_url ?? "";
  if (/^https?:\/\//i.test(logoUrl)) {
    try {
      const resp = await fetch(logoUrl);
      const ct = resp.headers.get("content-type") ?? "";
      if (resp.ok && /image\/(png|jpe?g)/i.test(ct)) {
        const ab = await resp.arrayBuffer();
        if (ab.byteLength <= 2e6) logo = Buffer.from(ab);
      }
    } catch {
    }
  }
  const marca = {
    nome: o?.nome_fantasia ?? o?.razao_social ?? "",
    corPrimaria: o?.cor_primaria ?? "#064ACB",
    logo,
    tagline: "",
    endereco: enderecoLinha,
    site: o?.dominio_proprio ?? "",
    email: o?.email_contato ?? ""
  };
  const modelo = montarDocumentoAvaliacao(montarDadosAvaliacao(cab, secoes, fotos, marca));
  const pdf = await renderizarPdf(modelo);
  const docx = await renderizarDocx(modelo);
  const { data: docsExistentes } = await supabase.from("avaliacao_anexos").select("metadados").eq("avaliacao_id", avaliacaoId).eq("tipo", "documento").is("excluido_em", null);
  const versao = proximaVersaoDocumento(docsExistentes ?? []);
  const arquivos = [
    { ext: "pdf", bytes: pdf, mime: "application/pdf" },
    {
      ext: "docx",
      bytes: docx,
      mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    }
  ].map((f) => ({ ...f, caminho: caminhoDocumento(cab.organizacao_id, avaliacaoId, versao, f.ext) }));
  const subidos = [];
  for (const a of arquivos) {
    const { error: upErr } = await supabase.storage.from(BUCKET_AVALIACOES).upload(a.caminho, a.bytes, { contentType: a.mime, upsert: false });
    if (upErr) {
      if (subidos.length) await supabase.storage.from(BUCKET_AVALIACOES).remove(subidos);
      return c.json({ error: `Falha no upload (${a.ext}): ${upErr.message}` }, 500);
    }
    subidos.push(a.caminho);
  }
  const { error: insErr } = await supabase.from("avaliacao_anexos").insert(
    arquivos.map((a) => ({
      organizacao_id: cab.organizacao_id,
      avaliacao_id: avaliacaoId,
      tipo: "documento",
      caminho_storage: a.caminho,
      nome_original: `documento-v${versao}.${a.ext}`,
      ordem: versao,
      metadados: { versao, formato: a.ext }
    }))
  );
  if (insErr) {
    await supabase.storage.from(BUCKET_AVALIACOES).remove(subidos);
    return c.json({ error: insErr.message }, 400);
  }
  const hash = createHash("sha256").update(pdf).digest("hex");
  await supabase.from("avaliacoes").update({ hash_documento: hash }).eq("id", avaliacaoId);
  return c.json({ versao });
});

// src/vercel-entry.ts
var config = { runtime: "nodejs" };
var vercel_entry_default = getRequestListener(app.fetch);
export {
  config,
  vercel_entry_default as default
};
