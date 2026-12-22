/*
 * fetch-wrapper.ts
 *
 * Makes fetch() trust our CA certs. Certs loaded on first use.
 *
 * This is part of webOS Homebrew Channel
 * https://github.com/webosbrew/webos-homebrew-channel
 * Copyright 2024 throwaway96.
 */

import http from 'http';
import https from 'https';

import { loadCertDir } from '@throwaway96/node-load-cert-dir';

import fetch from 'node-fetch';

function createAgent(): https.Agent {
  const certsDir = __dirname + '/certs';
  const certs = loadCertDir(certsDir, {
    logLevel: 0,
  });

  // Node.js 8 defaults to a single curve, which can reject the repository's certificate.
  // see nodejs/node#16196
  const ecdhCurve = process.versions.node.split('.')[0] === '8' ? 'auto' : undefined;

  return new https.Agent({ ca: certs, ecdhCurve });
}

let defaultHttpsAgent: https.Agent | null = null;

export function fetchWrapper(url: fetch.RequestInfo, init?: fetch.RequestInit): Promise<fetch.Response> {
  defaultHttpsAgent ??= createAgent();

  init ??= {};

  init.agent = (parsedURL: URL): http.RequestOptions['agent'] => {
    if (parsedURL.protocol == 'http:') {
      return http.globalAgent;
    } else {
      return defaultHttpsAgent as https.Agent;
    }
  };

  return fetch(url, init);
}
