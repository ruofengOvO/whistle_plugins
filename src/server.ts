export default (
  server: Whistle.PluginServer,
  options: Whistle.PluginOptions
) => {
  // handle http request
  server.on(
    "request",
    (req: Whistle.PluginServerRequest, res: Whistle.PluginServerResponse) => {
      // 立即返回响应
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ msg: "继续！重复！加油！", code: 500 }));

      // 收集请求体数据
      let body = Buffer.alloc(0);
      req.on("data", (chunk: Buffer) => {
        body = Buffer.concat([body, chunk]);
      });

      req.on("end", () => {
        // 配置并发请求次数
        const concurrentRequests = 50;

        // 创建fetch请求数组并并发执行
        const fetchPromises = Array.from(
          { length: concurrentRequests },
          (_, i) => {
            const requestIndex = i + 1;

            return fetch(req.originalReq.fullUrl, {
              method: req.method,
              headers: req.headers as HeadersInit,
              body: body.length > 0 ? body : undefined,
            })
              .then(async (response) => {
                const responseBody = await response.text();
                const now = new Date();
                const timeStr =
                  `${String(now.getHours()).padStart(2, "0")}:` +
                  `${String(now.getMinutes()).padStart(2, "0")}:` +
                  `${String(now.getSeconds()).padStart(2, "0")}.` +
                  `${String(now.getMilliseconds()).padStart(3, "0")}`;
                console.log(
                  `[Response ${requestIndex} Time: ${timeStr}] Body: ${responseBody}`
                );

                return { requestIndex, success: true };
              })
              .catch((error) => {
                console.error(
                  `[Request ${requestIndex}] Error:`,
                  error.message
                );
                return { requestIndex, success: false, error };
              });
          }
        );

        // 等待所有请求完成
        Promise.allSettled(fetchPromises).then((results) => {
          const successful = results.filter(
            (r) => r.status === "fulfilled" && r.value.success
          ).length;
          const failed = results.length - successful;
          console.log(
            `[Summary] ${successful} requests successful, ${failed} requests failed`
          );
        });
      });
    }
  );

  // handle websocket request
  server.on(
    "upgrade",
    (req: Whistle.PluginServerRequest, socket: Whistle.PluginServerSocket) => {
      // do something
      req.passThrough();
    }
  );

  // handle tunnel request
  server.on(
    "connect",
    (req: Whistle.PluginServerRequest, socket: Whistle.PluginServerSocket) => {
      // do something
      req.passThrough();
    }
  );
};
