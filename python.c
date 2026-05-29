#include <stdio.h>
#include <string.h>
#include <stdlib.h>

#define MAX 1000

void pythonToC(char lines[][MAX], int n);
void cToPython(char lines[][MAX], int n);

int main()
{
    int choice, n;
    char lines[200][MAX];

    printf("=====================================\n");
    printf(" PYTHON <-> C CODE CONVERTER\n");
    printf("=====================================\n");

    printf("1. Python to C\n");
    printf("2. C to Python\n");
    printf("Enter Choice: ");
    scanf("%d", &choice);

    getchar();

    printf("\nEnter number of lines: ");
    scanf("%d", &n);
    getchar();

    printf("\nEnter Code:\n");

    for (int i = 0; i < n; i++)
    {
        fgets(lines[i], MAX, stdin);
        lines[i][strcspn(lines[i], "\n")] = '\0';
    }

    printf("\n================ CONVERTED CODE ================\n\n");

    if (choice == 1)
        pythonToC(lines, n);
    else if (choice == 2)
        cToPython(lines, n);
    else
        printf("Invalid Choice!\n");

    return 0;
}

/*PYTHON TO C*/

void pythonToC(char lines[][MAX], int n)
{

    printf("#include <stdio.h>\n\n");
    printf("int main() {\n");

    int indentLevel = 1;

    for (int i = 0; i < n; i++)
    {

        char line[MAX];
        strcpy(line, lines[i]);

        /* print() */
        if (strstr(line, "print("))
        {

            char temp[MAX];

            sscanf(line, "print(%[^)])", temp);

            for (int j = 0; j < indentLevel; j++)
                printf("    ");

            printf("printf(\"%%s\\n\", %s);\n", temp);
        }

        /* input() */
        else if (strstr(line, "input("))
        {

            char var[MAX];

            sscanf(line, "%[^=]= input()", var);

            for (int j = 0; j < indentLevel; j++)
                printf("    ");

            printf("int %s;\n", var);

            for (int j = 0; j < indentLevel; j++)
                printf("    ");

            printf("scanf(\"%%d\", &%s);\n", var);
        }

        /* if */
        else if (strstr(line, "if "))
        {

            char condition[MAX];

            sscanf(line, "if %[^\n]", condition);

            condition[strlen(condition) - 1] = '\0';

            for (int j = 0; j < indentLevel; j++)
                printf("    ");

            printf("if (%s) {\n", condition);

            indentLevel++;
        }

        /* else */
        else if (strstr(line, "else:"))
        {

            indentLevel--;

            for (int j = 0; j < indentLevel; j++)
                printf("    ");

            printf("} else {\n");

            indentLevel++;
        }

        /* while */
        else if (strstr(line, "while "))
        {

            char condition[MAX];

            sscanf(line, "while %[^\n]", condition);

            condition[strlen(condition) - 1] = '\0';

            for (int j = 0; j < indentLevel; j++)
                printf("    ");

            printf("while (%s) {\n", condition);

            indentLevel++;
        }

        /* for loop */
        else if (strstr(line, "for "))
        {

            char var[MAX];
            int start, end;

            sscanf(line,
                   "for %s in range(%d,%d):",
                   var,
                   &start,
                   &end);

            for (int j = 0; j < indentLevel; j++)
                printf("    ");

            printf("for(int %s=%d; %s<%d; %s++) {\n",
                   var,
                   start,
                   var,
                   end,
                   var);

            indentLevel++;
        }

        /* normal statement */
        else
        {

            for (int j = 0; j < indentLevel; j++)
                printf("    ");

            printf("%s;\n", line);
        }
    }

    while (indentLevel > 1)
    {
        indentLevel--;

        for (int j = 0; j < indentLevel; j++)
            printf("    ");

        printf("}\n");
    }

    printf("\n    return 0;\n");
    printf("}\n");
}

/*C TO PYTHON*/

void cToPython(char lines[][MAX], int n)
{

    int indent = 0;

    for (int i = 0; i < n; i++)
    {

        char line[MAX];
        strcpy(line, lines[i]);

        /* remove semicolon */
        if (line[strlen(line) - 1] == ';')
            line[strlen(line) - 1] = '\0';

        /* closing brace */
        if (strstr(line, "}"))
        {
            indent--;
            continue;
        }

        for (int j = 0; j < indent; j++)
            printf("    ");

        /* printf */
        if (strstr(line, "printf"))
        {

            char temp[MAX];

            sscanf(line, "printf(\"%%s\\n\", %[^\n])", temp);

            printf("print(%s)\n", temp);
        }

        /* scanf */
        else if (strstr(line, "scanf"))
        {

            char var[MAX];

            sscanf(line, "scanf(\"%%d\", &%[^)])", var);

            printf("%s = int(input())\n", var);
        }

        /* if */
        else if (strstr(line, "if"))
        {

            char condition[MAX];

            sscanf(line, "if (%[^)])", condition);

            printf("if %s:\n", condition);

            indent++;
        }

        /* else */
        else if (strstr(line, "else"))
        {

            printf("else:\n");

            indent++;
        }

        /* while */
        else if (strstr(line, "while"))
        {

            char condition[MAX];

            sscanf(line, "while (%[^)])", condition);

            printf("while %s:\n", condition);

            indent++;
        }

        /* for */
        else if (strstr(line, "for"))
        {

            char var[MAX];
            int start, end;

            sscanf(line,
                   "for(int %[^=]=%d; %*[^<]<%d",
                   var,
                   &start,
                   &end);

            printf("for %s in range(%d,%d):\n",
                   var,
                   start,
                   end);

            indent++;
        }

        /* ignore headers */
        else if (strstr(line, "#include"))
        {
            continue;
        }

        /* ignore main */
        else if (strstr(line, "int main()"))
        {
            continue;
        }

        /* return */
        else if (strstr(line, "return 0"))
        {
            continue;
        }

        /* variable declaration */
        else if (strstr(line, "int "))
        {

            char var[MAX], value[MAX];

            if (sscanf(line, "int %[^=]=%s", var, value) == 2)
                printf("%s = %s\n", var, value);
            else
                printf("%s\n", line);
        }

        else
        {
            printf("%s\n", line);
        }
    }
}
