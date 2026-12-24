# OpenGateway for Pi & OMP

One [OpenGateway](https://opengateway.ai) provider; two native extensions.

**Designed for independent use with either [Pi](https://github.com/earendil-works/pi) or [Oh My Pi](https://github.com/can1357/oh-my-pi)** *(no, you don't need both)*.

Dynamic model discovery, loads in automatically:
- the full OpenGateway catalog (`/v1/models`) with creator/model IDs (e.g. `openai/gpt-5-mini`), filtered to chat-capable models,
- optional metadata enrichment from OpenRouter & Models.dev,
- pricing remains unknown unless an explicit priced source is injected; the catalog has no public per-token price feed.

Refreshes before inference, without silently substituting models.

## Install

### **[Pi](https://github.com/earendil-works/pi)**
```sh
pi install npm:pi-omp-opengateway
```

### **[OMP](https://github.com/can1357/oh-my-pi)**
```sh
omp plugin install pi-omp-opengateway
```

## Usage

1. Create an [API key on OpenGateway](https://apis.opengateway.ai/).
2. In [Pi](https://github.com/earendil-works/pi) or [OMP](https://github.com/can1357/oh-my-pi), run `/login`, select OpenGateway & paste your key.
3. Select an OpenGateway model from the native picker.

For headless use, set `OPENGATEWAY_API_KEY`.

`/opengateway info` — model details. The catalog refreshes automatically in the background on startup and before inference; there is no refresh command.

**Preview:** native host installation and authenticated live inference have not been verified; see [Architecture](SPEC.md).

[Architecture](SPEC.md)
