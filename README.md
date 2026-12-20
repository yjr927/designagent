# Forma

An editable design studio for designers. Draw or upload past work to build a personal style, write a brief, then review each change before applying it. Sketch up to three icon ideas to generate four editable versions.

[Open in GitHub Codespaces](https://codespaces.new/yjr927/designagent) · [36-second walkthrough](demo/Forma-Demo.mp4) · [Download the offline demo](https://github.com/yjr927/designagent/raw/refs/heads/main/demo/Forma-Demo.html)

## Use OpenAI in your Codespace

1. Save an `OPENAI_API_KEY` in [Codespaces secrets](https://github.com/settings/codespaces/new) and grant access to `yjr927/designagent`.
2. Open a Codespace for this repository. The studio starts automatically on port 8000.
3. Open the private studio link printed at startup. To display the link again, run `python3 start_codespace.py` in the Codespace terminal. Keep the forwarded port private.
4. In the studio, enter a brief and click **Create**. Click a layer, enter a revision, then choose **Preview** and **Apply**. Use **Sketch icon → Generate 4** for image-based variants.

After updating a Codespaces secret, stop and restart the Codespace so the process receives its new environment. Open the new private link. The header identifies the active generation mode. **Play demo** runs the offline example.

## Run on a Mac

With Python 3.9 or newer, run `python3 server.py --open` in the repository. Enter your OpenAI key at the hidden terminal prompt or supply it through the `OPENAI_API_KEY` environment variable. Press Enter at the blank prompt for local mode. The private browser link expires when the server stops.

## What the live editor sends

Page creation and revisions use the OpenAI Responses API with structured outputs. Each request includes the brief, unlocked field definitions, the current field values and up to four small reference images. Image variations send up to three sketches and two style references to the Images Edits API in one request. Forma traces the four returned images into editable strokes. Simple line icons work best. Review, history, exports and personal style storage run in the browser.

The default models are `gpt-5.4-mini` and `gpt-image-2.6-flare`. Set `FORMA_TEXT_MODEL` or `FORMA_IMAGE_MODEL` on the server to use another compatible model. Live generation uses the API project's billing. Use `python3 server.py --check` to check model access. Run `python3 -m unittest discover -s tests` to test the service without making OpenAI calls.

The server reads the API key in its own process and binds to loopback. The private studio link pairs one browser tab with the server using a separate access token. Keep that link private. Projects and references stay in the browser where you created them.

