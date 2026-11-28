<!-- Generated from workspace.dsl by `npm run bar -- diagrams`. Do not edit: the bar fails when this page is not current. -->

# Architecture diagrams

Generated from the architecture model, [workspace.dsl](workspace.dsl).

## context

```mermaid
graph TB
  linkStyle default fill:#ffffff

  subgraph diagram ["System Context View: Sample Target"]
    style diagram fill:#ffffff,stroke:#ffffff

    1["<div style='font-weight: bold'>Visitor</div><div style='font-size: 70%; margin-top: 0px'>[Person]</div><div style='font-size: 80%; margin-top:10px'>Opens the greeting page.</div>"]
    style 1 fill:#ffffff,stroke:#444444,color:#444444
    2["<div style='font-weight: bold'>Sample Target</div><div style='font-size: 70%; margin-top: 0px'>[Software System]</div><div style='font-size: 80%; margin-top:10px'>A one-page greeting app, used<br />to prove the software factory<br />end to end.</div>"]
    style 2 fill:#ffffff,stroke:#444444,color:#444444

    1-. "<div>Opens the page in</div><div style='font-size: 70%'></div>" .->2

  end
```

## components

```mermaid
graph TB
  linkStyle default fill:#ffffff

  subgraph diagram ["Component View: Sample Target - Greeting app"]
    style diagram fill:#ffffff,stroke:#ffffff

    1["<div style='font-weight: bold'>Visitor</div><div style='font-size: 70%; margin-top: 0px'>[Person]</div><div style='font-size: 80%; margin-top:10px'>Opens the greeting page.</div>"]
    style 1 fill:#ffffff,stroke:#444444,color:#444444

    subgraph 2 ["Sample Target"]
      style 2 fill:#ffffff,stroke:#444444,color:#444444

      subgraph 3 ["Greeting app"]
        style 3 fill:#ffffff,stroke:#444444,color:#444444

        4["<div style='font-weight: bold'>Server</div><div style='font-size: 70%; margin-top: 0px'>[Component: TypeScript]</div><div style='font-size: 80%; margin-top:10px'>Answers GET / with the page,<br />and anything else with not<br />found.</div>"]
        style 4 fill:#ffffff,stroke:#444444,color:#444444
        5["<div style='font-weight: bold'>Greeting</div><div style='font-size: 70%; margin-top: 0px'>[Component: TypeScript]</div><div style='font-size: 80%; margin-top:10px'>Says who the page greets.</div>"]
        style 5 fill:#ffffff,stroke:#444444,color:#444444
      end

    end

    1-. "<div>Opens the page in</div><div style='font-size: 70%'></div>" .->4
    4-. "<div>Asks what to say</div><div style='font-size: 70%'></div>" .->5

  end
```
