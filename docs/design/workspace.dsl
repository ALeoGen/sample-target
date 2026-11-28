workspace "Sample Target" "The Sample Target's architecture. Every diagram in docs/design/architecture.md is generated from this file, and the factory's Quality bar checks that it matches the code." {

    !identifiers hierarchical

    model {
        visitor = person "Visitor" "Opens the greeting page."

        sample = softwareSystem "Sample Target" "A one-page greeting app, used to prove the software factory end to end." {
            app = container "Greeting app" "Serves the one page." "TypeScript on Node.js" {
                server = component "Server" "Answers GET / with the page, and anything else with not found." "TypeScript" {
                    properties {
                        "source" "src/server.ts,src/main.ts,test/server.test.ts"
                    }
                }
                greeting = component "Greeting" "Says who the page greets." "TypeScript" {
                    properties {
                        "source" "src/greeting.ts,test/greeting.test.ts"
                    }
                }
            }
        }

        visitor -> sample.app.server "Opens the page in"
        sample.app.server -> sample.app.greeting "Asks what to say"
    }

    views {
        systemContext sample "context" {
            include *
        }
        component sample.app "components" {
            include *
        }
    }
}
