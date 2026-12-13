<script lang="ts">
  import * as MyTraceLight from '@mytracelight/sveltekit';

  async function getMyTraceLightData() {
    MyTraceLight.startSpan({
      name: 'Example Frontend Span',
    }, async () => {
      const res = await fetch('/mytracelight-example');
      if (!res.ok) {
        throw new Error('MyTraceLight Example Frontend Error');
      }
    })
  }
</script>

<h1>Check Build</h1>

<p>
  This route only exists to check that Typescript definitions
  and auto instrumentation are working when the project is built.
</p>
